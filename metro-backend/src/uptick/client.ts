// UptickPay 商户 OpenAPI 客户端
// 文档：商户 OpenAPI 接入手册 / 商户 OpenAPI 接口文档
//
// 鉴权（接入手册 3）：
//   请求头：X-Api-Key / X-Timestamp / X-Nonce / X-Signature / Content-Type
//   签名原文（五段用 \n 连接）：
//     METHOD \n PATH \n TIMESTAMP \n NONCE \n SHA256(Body)
//   其中 PATH 为 requestURI（不含域名、不含 query）；无 Body 时 SHA256("")。
//   签名 = HMAC-SHA256_HEX(apiSecret, 待签字符串)
//
// 接口（接口文档）：
//   连通性：GET  /v1/merchant/ping
//   创单：  POST /v1/merchant/payment/create   （FIAT 返回 Stripe 收银台 payUrl）
//   查单：  GET  /v1/merchant/payment/{orderId}
import 'dotenv/config';
import crypto from 'node:crypto';

const UPTICK_BASE = process.env.UPTICK_BASE || 'https://api-beta.pay.uptick.network';
const API_KEY = process.env.UPTICK_ACCESS_KEY || '';
const API_SECRET = process.env.UPTICK_API_SECRET || '';

export interface CreatePaymentResp {
  code: number;
  message: string;
  data?: {
    orderId?: string;
    payUrl?: string;
    payToken?: string;
    status?: string;
    amountUsd?: number;
    netAmountUsd?: number;
    platformFeeUsd?: number;
  };
}

export interface QueryPaymentResp {
  code: number;
  message: string;
  data?: {
    orderId?: string;
    status?: string; // PENDING_PAYMENT / PAID / COMPLETED / CANCELLED / EXPIRED ...
    payType?: string;
    amount?: number;
    currency?: string;
    payUrl?: string;
    clientOrderNo?: string;
    completedAt?: string;
  };
}

function sha256Hex(data: string): string {
  return crypto.createHash('sha256').update(data, 'utf8').digest('hex');
}

function hmacHex(secret: string, data: string): string {
  return crypto.createHmac('sha256', secret).update(data, 'utf8').digest('hex');
}

/** 按接入手册 3.2 计算 X-Signature */
export function signUptick(method: string, path: string, timestamp: string, nonce: string, body: string): string {
  const bodyHash = sha256Hex(body);
  const content = [method.toUpperCase(), path, timestamp, nonce, bodyHash].join('\n');
  return hmacHex(API_SECRET, content);
}

function buildHeaders(method: 'GET' | 'POST', path: string, bodyJson: string) {
  const timestamp = String(Date.now());
  const nonce = crypto.randomUUID();
  const signature = signUptick(method, path, timestamp, nonce, bodyJson);
  return {
    'Content-Type': 'application/json',
    'X-Api-Key': API_KEY,
    'X-Timestamp': timestamp,
    'X-Nonce': nonce,
    'X-Signature': signature,
  };
}

async function callUptick<T>(path: string, method: 'GET' | 'POST', payload?: unknown): Promise<T> {
  const bodyJson = payload ? JSON.stringify(payload) : '';
  const headers = buildHeaders(method, path, bodyJson);
  const url = `${UPTICK_BASE}${path}`;
  const resp = await fetch(url, {
    method,
    headers,
    body: method === 'POST' ? bodyJson : undefined,
  });
  const text = await resp.text();
  let json: T;
  try {
    json = JSON.parse(text) as T;
  } catch {
    throw new Error(`Uptick 返回非 JSON (${resp.status}): ${text.slice(0, 200)}`);
  }
  return json;
}

/**
 * 连通性检测（接入手册 1.1 / 联调清单）；用于验证 HMAC 签名是否正确。
 * 注意：GET 无 Body，SHA256("")，PATH=/v1/merchant/ping。
 */
export async function ping(): Promise<{code: number; message: string; data?: any}> {
  return callUptick('/v1/merchant/ping', 'GET');
}

/** 创建商户收款单（接口文档 2.1）。payType 默认 FIAT（Stripe 收银台）。 */
export async function createPayment(input: {
  payType?: 'FIAT' | 'CRYPTO';
  amount: number;
  currency?: string;
  idempotencyKey: string; // 幂等键，用商户订单号
  clientOrderNo?: string;
  callbackUrl?: string;
  title?: string;
  /** 支付完成后回跳地址（用户在收银台完成支付后，Uptick/Stripe 跳转的目标）。 */
  returnUrl?: string;
}): Promise<CreatePaymentResp> {
  const payload: Record<string, unknown> = {
    payType: input.payType || 'FIAT',
    amount: Number(input.amount.toFixed(2)),
    currency: input.currency || 'USD',
    idempotencyKey: input.idempotencyKey,
    clientOrderNo: input.clientOrderNo,
    callbackUrl: input.callbackUrl,
    title: input.title,
  };
  // 仅当提供了回跳地址才附加，避免传 undefined 字段
  if (input.returnUrl) payload.returnUrl = input.returnUrl;
  return callUptick<CreatePaymentResp>('/v1/merchant/payment/create', 'POST', payload);
}

/** 查询支付单（接口文档 2.2）。PATH=/v1/merchant/payment/{orderId} */
export async function queryPayment(orderId: string): Promise<QueryPaymentResp> {
  return callUptick<QueryPaymentResp>(`/v1/merchant/payment/${encodeURIComponent(orderId)}`, 'GET');
}

// ===================== 回调验签（接入手册 5.2） =====================
// Body 为 JSON 对象，字段均为字符串。验签：
//   1) 取出 sign，其余字段参与签名；
//   2) 按 key 字典序拼接：key1=value1&key2=value2...（null 当空串）；
//   3) expected = HMAC_SHA256_HEX(apiSecret, 拼接串)；与 sign 比较（忽略大小写）。

/** 校验回调请求签名（接入手册 5.2）。headers 用于取 Content-Type；body 为原始 JSON 文本。 */
export function verifyNotify(bodyJson: string): boolean {
  let body: Record<string, any>;
  try {
    body = JSON.parse(bodyJson);
  } catch {
    return false;
  }
  const sign = body.sign;
  if (typeof sign !== 'string' || !sign) return false;
  const keys = Object.keys(body)
    .filter((k) => k !== 'sign')
    .sort();
  const joined = keys.map((k) => `${k}=${body[k] == null ? '' : String(body[k])}`).join('&');
  const expected = hmacHex(API_SECRET, joined);
  const a = Buffer.from(sign.toLowerCase());
  const b = Buffer.from(expected.toLowerCase());
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface UptickNotifyBody {
  eventType?: string;
  orderNo?: string; // 优先 clientOrderNo，否则平台 orderId
  orderId?: string;
  status?: string;
  payHash?: string;
  timestamp?: string;
  sign?: string;
  [k: string]: any;
}

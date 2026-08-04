// MySQL 连接池（mysql2/promise）。配置来自 .env。
// 所有数据访问统一经此池，不在业务代码里直接建连接。
import 'dotenv/config';
import mysql from 'mysql2/promise';

const config = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'metro_chain',
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  charset: 'utf8mb4',
  // 本地开发常用 socket 或 TCP；这里走 TCP，必要可在 .env 增加 DB_SOCKET
  ...(process.env.DB_SOCKET ? {socketPath: process.env.DB_SOCKET} : {}),
};

// 用于「建库/建表」的管理连接（不指定 database）
export const adminPool = mysql.createPool({
  host: config.host,
  port: config.port,
  user: config.user,
  password: config.password,
  connectionLimit: 2,
  charset: 'utf8mb4',
  ...(process.env.DB_SOCKET ? {socketPath: process.env.DB_SOCKET} : {}),
});

// 业务连接池（指定 database）
export const pool = mysql.createPool(config);

export async function query(
  sql: string,
  params?: any[],
): Promise<[any, any]> {
  return pool.query(sql, params);
}

export async function getConnection() {
  return pool.getConnection();
}

export async function ping(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

// Swagger / OpenAPI 配置：基于 JSDoc 注解自动生成文档，挂载在 /api-docs。
import swaggerJsdoc from 'swagger-jsdoc';
const options = {
    definition: {
        openapi: '3.0.3',
        info: {
            title: 'MetroChain 业务后端 API',
            version: '1.0.0',
            description: 'MetroChain 运营后台与移动端共用的业务后端 API 文档。\n\n' +
                '- H1 地铁数据：城市 / 线路 / 站点 / 聚合图（底层 MySQL）\n' +
                '- H2–H6 运营数据：活动 / 空投 / 用户 / 看板指标 / 内容推送（通用 CRUD）',
        },
        servers: [
            { url: 'http://localhost:3000', description: '本地开发服务' },
        ],
        components: {
            schemas: {
                GeoPoint: {
                    type: 'object',
                    properties: {
                        latitude: { type: 'number', example: 31.2304 },
                        longitude: { type: 'number', example: 121.4737 },
                    },
                },
                CityDTO: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'hk' },
                        name: { type: 'string', example: '香港' },
                        nameEn: { type: 'string', example: 'Hong Kong' },
                        center: { $ref: '#/components/schemas/GeoPoint' },
                        defaultGeofenceRadius: { type: 'integer', example: 120 },
                        lineCount: { type: 'integer', example: 11 },
                        stationCount: { type: 'integer', example: 98 },
                    },
                },
                StationExit: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'A' },
                        name: { type: 'string', example: '尖沙咀站 A 出口' },
                        location: { $ref: '#/components/schemas/GeoPoint' },
                    },
                },
                TrainTime: {
                    type: 'object',
                    properties: {
                        up: { type: 'string', example: '06:00' },
                        down: { type: 'string', example: '06:12' },
                    },
                },
                LineDTO: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'l_1' },
                        cityId: { type: 'string', example: 'hk' },
                        name: { type: 'string', example: '荃湾线' },
                        nameEn: { type: 'string', example: 'Tsuen Wan Line' },
                        color: { type: 'string', example: '#e3342f' },
                        stationIds: {
                            type: 'array',
                            items: { type: 'string' },
                            example: ['s_1', 's_2'],
                        },
                        segmentDistances: {
                            type: 'array',
                            items: { type: 'number' },
                            example: [1200, 980],
                        },
                    },
                },
                StationDTO: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 's_1' },
                        cityId: { type: 'string', example: 'hk' },
                        name: { type: 'string', example: '中环' },
                        nameEn: { type: 'string', example: 'Central' },
                        latitude: { type: 'number', example: 22.2819 },
                        longitude: { type: 'number', example: 114.1588 },
                        geofenceRadius: { type: 'integer', example: 120 },
                        lineIds: { type: 'array', items: { type: 'string' }, example: ['l_1', 'l_2'] },
                        isTransfer: { type: 'boolean', example: true },
                        firstTrain: { $ref: '#/components/schemas/TrainTime' },
                        lastTrain: { $ref: '#/components/schemas/TrainTime' },
                        exits: {
                            type: 'array',
                            items: { $ref: '#/components/schemas/StationExit' },
                        },
                    },
                },
                MetroGraph: {
                    type: 'object',
                    properties: {
                        city: { $ref: '#/components/schemas/CityDTO' },
                        lines: { type: 'array', items: { $ref: '#/components/schemas/LineDTO' } },
                        stations: { type: 'array', items: { $ref: '#/components/schemas/StationDTO' } },
                    },
                },
                Activity: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'a_1' },
                        title: { type: 'string', example: '太古广场快闪店' },
                        type: { type: 'string', example: 'popup' },
                        city: { type: 'string', example: 'hk' },
                        status: { type: 'string', enum: ['online', 'offline'], example: 'online' },
                        rewardPoints: { type: 'integer', example: 200 },
                        enrolled: { type: 'integer', example: 128 },
                        capacity: { type: 'integer', example: 500 },
                    },
                },
                Airdrop: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'ad_1' },
                        name: { type: 'string', example: '地铁开通纪念空投' },
                        totalAmount: { type: 'number', example: 1000000 },
                        distributed: { type: 'number', example: 320000 },
                        status: { type: 'string', enum: ['pending', 'active', 'finished'], example: 'active' },
                        minPoints: { type: 'integer', example: 100 },
                        minStops: { type: 'integer', example: 10 },
                        minActiveDays: { type: 'integer', example: 3 },
                    },
                },
                User: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'u_1' },
                        name: { type: 'string', example: '张三' },
                        totalStops: { type: 'integer', example: 320 },
                        totalRides: { type: 'integer', example: 180 },
                        risk: { type: 'string', enum: ['normal', 'warn', 'blocked'], example: 'normal' },
                        wallet: { type: 'string', example: '0xAbC123...' },
                    },
                },
                DailyMetric: {
                    type: 'object',
                    properties: {
                        date: { type: 'string', example: '2026-08-04' },
                        dau: { type: 'integer', example: 12453 },
                        rides: { type: 'integer', example: 42310 },
                        points: { type: 'integer', example: 980200 },
                        claims: { type: 'integer', example: 1320 },
                    },
                },
                PushTask: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'p_1' },
                        title: { type: 'string', example: '新线开通提醒' },
                        target: { type: 'string', example: 'hk' },
                        channel: { type: 'string', enum: ['activity', 'airdrop', 'notice'], example: 'notice' },
                        sent: { type: 'integer', example: 9800 },
                        status: { type: 'string', enum: ['draft', 'scheduled', 'sent'], example: 'sent' },
                    },
                },
                Error: {
                    type: 'object',
                    properties: {
                        message: { type: 'string', example: 'not found' },
                    },
                },
                Product: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'p_1' },
                        title: { type: 'string', example: '地铁联名咖啡券' },
                        titleEn: { type: 'string', example: 'Metro Coffee Voucher' },
                        description: { type: 'string', example: '凭券在指定门店兑换' },
                        imageUrl: { type: 'string', example: 'https://cdn.example.com/p1.png' },
                        pricePoints: { type: 'integer', example: 500, description: '积分价' },
                        priceUsd: { type: 'number', example: 6.99, description: '美元价（预留 UptickPay 支付）' },
                        payMethods: {
                            type: 'array',
                            items: { type: 'string', enum: ['points', 'usd'] },
                            example: ['points', 'usd'],
                        },
                        cityId: { type: 'string', nullable: true, example: 'hk' },
                        stock: { type: 'integer', example: 100 },
                        status: { type: 'string', enum: ['online', 'offline'], example: 'online' },
                    },
                },
            },
        },
    },
    // 扫描带 @swagger 注解的源码
    apis: ['./src/routes/*.ts', './src/index.ts'],
};
export const swaggerSpec = swaggerJsdoc(options);

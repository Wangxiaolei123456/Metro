-- MetroChain 后端数据库 Schema（MySQL 8 / 9 兼容）
-- 执行顺序：建库 -> 建表 -> 索引。迁移脚本 scripts/migrate.ts 会读取本文件并执行。
-- 命名约定：snake_case 表/列，InnoDB，utf8mb4。

-- ===== 用户与账户（对应 AdminUser + 后期业务扩展） =====
CREATE TABLE IF NOT EXISTS users (
  id              VARCHAR(64)  NOT NULL,                 -- 业务用户ID（如 u_001）
  name            VARCHAR(128) NOT NULL DEFAULT '',
  wallet          VARCHAR(128) DEFAULT NULL,             -- 关联链上钱包地址
  balance         BIGINT       NOT NULL DEFAULT 0,       -- 积分余额（后期业务）
  total_stops     INT          NOT NULL DEFAULT 0,       -- 累计站点数
  total_rides    INT          NOT NULL DEFAULT 0,       -- 累计乘车次数
  risk            ENUM('normal','warn','blocked') NOT NULL DEFAULT 'normal',
  status          ENUM('active','disabled') NOT NULL DEFAULT 'active',
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_users_wallet (wallet),
  KEY idx_users_risk (risk)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 城市（地铁聚合根） =====
CREATE TABLE IF NOT EXISTS cities (
  id                      VARCHAR(64)  NOT NULL,
  name                    VARCHAR(128) NOT NULL,
  name_en                 VARCHAR(128) NOT NULL DEFAULT '',
  center_latitude         DECIMAL(10,7) NOT NULL,
  center_longitude        DECIMAL(10,7) NOT NULL,
  default_geofence_radius INT          NOT NULL DEFAULT 120,
  created_at              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 线路 =====
-- 说明：表名使用 metro_lines（避免 lines 为 MySQL 保留字，省去反引号转义）。
CREATE TABLE IF NOT EXISTS metro_lines (
  id              VARCHAR(64)  NOT NULL,
  city_id         VARCHAR(64)  NOT NULL,
  name            VARCHAR(128) NOT NULL,
  name_en         VARCHAR(128) NOT NULL DEFAULT '',
  color           VARCHAR(16)  NOT NULL DEFAULT '#000000',
  segment_distances JSON        NULL,                     -- 相邻站间距（米）数组
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_lines_city (city_id),
  CONSTRAINT fk_lines_city FOREIGN KEY (city_id) REFERENCES cities (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 站点 =====
CREATE TABLE IF NOT EXISTS stations (
  id               VARCHAR(64)  NOT NULL,
  city_id          VARCHAR(64)  NOT NULL,
  name             VARCHAR(128) NOT NULL,
  name_en          VARCHAR(128) NOT NULL DEFAULT '',
  latitude         DECIMAL(10,7) NOT NULL,
  longitude        DECIMAL(10,7) NOT NULL,
  geofence_radius  INT          NULL,
  is_transfer      TINYINT(1)   NOT NULL DEFAULT 0,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_stations_city (city_id),
  KEY idx_stations_loc (latitude, longitude),
  CONSTRAINT fk_stations_city FOREIGN KEY (city_id) REFERENCES cities (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 线路-站点顺序关联（有序，支持换乘聚合与按序查询）
CREATE TABLE IF NOT EXISTS line_stations (
  line_id       VARCHAR(64) NOT NULL,
  station_id    VARCHAR(64) NOT NULL,
  seq           INT         NOT NULL,                     -- 线路内顺序（0 起）
  PRIMARY KEY (line_id, station_id),
  KEY idx_ls_station (station_id),
  CONSTRAINT fk_ls_line FOREIGN KEY (line_id) REFERENCES metro_lines (id) ON DELETE CASCADE,
  CONSTRAINT fk_ls_station FOREIGN KEY (station_id) REFERENCES stations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 首末班车（按方向 up/down）
CREATE TABLE IF NOT EXISTS station_trains (
  station_id   VARCHAR(64) NOT NULL,
  direction    ENUM('up','down') NOT NULL,
  first_train  VARCHAR(8)  NULL,                         -- HH:mm
  last_train   VARCHAR(8)  NULL,                         -- HH:mm
  PRIMARY KEY (station_id, direction),
  CONSTRAINT fk_st_first FOREIGN KEY (station_id) REFERENCES stations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 出入口
CREATE TABLE IF NOT EXISTS station_exits (
  id           VARCHAR(64)  NOT NULL,
  station_id   VARCHAR(64)  NOT NULL,
  exit_id      VARCHAR(16)  NOT NULL,                    -- A/B/C...
  name         VARCHAR(256) NOT NULL DEFAULT '',
  latitude     DECIMAL(10,7) NULL,
  longitude    DECIMAL(10,7) NULL,
  PRIMARY KEY (id),
  KEY idx_exits_station (station_id),
  CONSTRAINT fk_exits_station FOREIGN KEY (station_id) REFERENCES stations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 运营数据：活动/任务（H2） =====
CREATE TABLE IF NOT EXISTS activities (
  id              VARCHAR(64)  NOT NULL,
  title           VARCHAR(256) NOT NULL,
  type            VARCHAR(64)  NOT NULL DEFAULT 'merchant',
  city            VARCHAR(128) NOT NULL DEFAULT '',
  status          ENUM('online','offline') NOT NULL DEFAULT 'online',
  reward_points   INT          NOT NULL DEFAULT 0,
  enrolled        INT          NOT NULL DEFAULT 0,
  capacity        INT          NOT NULL DEFAULT 0,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 运营数据：空投（H3） =====
CREATE TABLE IF NOT EXISTS airdrops (
  id               VARCHAR(64)  NOT NULL,
  name             VARCHAR(256) NOT NULL,
  total_amount     BIGINT       NOT NULL DEFAULT 0,
  distributed      BIGINT       NOT NULL DEFAULT 0,
  status           ENUM('pending','active','finished') NOT NULL DEFAULT 'pending',
  min_points       INT          NULL,
  min_stops        INT          NULL,
  min_active_days  INT          NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 运营数据：每日指标（H5） =====
CREATE TABLE IF NOT EXISTS daily_metrics (
  date       VARCHAR(16)  NOT NULL,                      -- 业务日期键（如 07-21）
  dau        INT          NOT NULL DEFAULT 0,
  rides      INT          NOT NULL DEFAULT 0,
  points     INT          NOT NULL DEFAULT 0,
  claims     INT          NOT NULL DEFAULT 0,
  PRIMARY KEY (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 运营数据：内容推送（H6） =====
CREATE TABLE IF NOT EXISTS push_tasks (
  id         VARCHAR(64)  NOT NULL,
  title      VARCHAR(256) NOT NULL,
  target     VARCHAR(128) NOT NULL DEFAULT '',
  channel    ENUM('activity','airdrop','notice') NOT NULL DEFAULT 'activity',
  sent       INT          NOT NULL DEFAULT 0,
  status     ENUM('draft','scheduled','sent') NOT NULL DEFAULT 'draft',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 商城商品（由 metro-admin 配置，MetroApp 消费） =====
-- 支持双标价：price_points（积分价）与 price_usd（美元价），
-- 支付方式 pay_methods(JSON 数组) 取值：points（积分）/ usd（美元，预留 UptickPay）。
CREATE TABLE IF NOT EXISTS products (
  id             VARCHAR(64)  NOT NULL,
  title          VARCHAR(128) NOT NULL,
  title_en       VARCHAR(128) NOT NULL DEFAULT '',
  description    TEXT         NULL,
  image_url      VARCHAR(512) NULL,
  price_points   INT          NOT NULL DEFAULT 0,           -- 积分价
  price_usd      DECIMAL(10,2) NOT NULL DEFAULT 0.00,       -- 美元价（预留 USD 支付）
  pay_methods    JSON         NOT NULL,                     -- ["points","usd"]
  city_id        VARCHAR(64)  NULL,                         -- 关联城市（可空=全部）
  stock          INT          NOT NULL DEFAULT 0,           -- 库存（0 表示不限）
  status         ENUM('online','offline') NOT NULL DEFAULT 'online',
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_products_city (city_id),
  KEY idx_products_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 后期业务逻辑预留表 =====
-- 商城订单（呼应 MetroApp 商城：ordertrade / order）
-- 支持积分(points)与美元(usd/UptickPay)两种支付方式。
CREATE TABLE IF NOT EXISTS orders (
  id            VARCHAR(64)  NOT NULL,
  user_id       VARCHAR(64)  NOT NULL,
  city_id       VARCHAR(64)  NULL,
  merchant_id   VARCHAR(64)  NULL,
  product_id    VARCHAR(64)  NULL,                          -- 关联商品
  quantity      INT          NOT NULL DEFAULT 1,
  pay_method    ENUM('points','usd') NOT NULL DEFAULT 'points',
  total_point   INT          NOT NULL DEFAULT 0,            -- 积分支付金额（points）
  total_usd     DECIMAL(10,2) NOT NULL DEFAULT 0.00,        -- 美元支付金额（usd）
  status        ENUM('created','paid','cancelled','done') NOT NULL DEFAULT 'created',
  up_order_no   VARCHAR(64)  NULL,                          -- Uptick 支付单号（usd 支付）
  up_checkout_url VARCHAR(512) NULL,                        -- Uptick 收银台跳转地址（usd 支付）
  paid_at       DATETIME     NULL,                          -- 实际支付完成时间
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_orders_user (user_id),
  KEY idx_orders_status (status),
  KEY idx_orders_up_order_no (up_order_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 乘车记录（支撑 total_stops / total_rides / 风控）
CREATE TABLE IF NOT EXISTS ride_records (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  user_id      VARCHAR(64)  NOT NULL,
  city_id      VARCHAR(64)  NULL,
  line_id      VARCHAR(64)  NULL,
  from_station VARCHAR(64)  NULL,
  to_station   VARCHAR(64)  NULL,
  ride_date    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_rr_user (user_id),
  KEY idx_rr_date (ride_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 积分流水（每一次积分变动一条记录） =====
CREATE TABLE IF NOT EXISTS point_transactions (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  user_id      VARCHAR(64)  NOT NULL,
  type         ENUM('ride','signin','task','activity','airdrop','exchange','refund','admin') NOT NULL,
  amount       INT          NOT NULL,                          -- 正=获得，负=消耗
  balance_after INT         NOT NULL DEFAULT 0,                -- 变动后余额快照
  ref_id       VARCHAR(64)  NULL,                              -- 关联单号（订单/活动/任务）
  remark       VARCHAR(255) NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pt_user (user_id),
  KEY idx_pt_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 任务定义（运营可配置；App 读取并展示进度） =====
CREATE TABLE IF NOT EXISTS task_defs (
  id            VARCHAR(64)  NOT NULL,
  title         VARCHAR(255) NOT NULL,
  title_en      VARCHAR(255) NULL,
  descr         VARCHAR(255) NULL,
  type          ENUM('ride','invite','profile','community','checkin','refer') NOT NULL,
  target        INT          NOT NULL DEFAULT 1,               -- 完成目标值
  reward_points INT          NOT NULL DEFAULT 0,
  sort_order    INT          NOT NULL DEFAULT 0,
  status        ENUM('online','offline') NOT NULL DEFAULT 'online',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 用户任务进度（每个用户每条任务一条） =====
CREATE TABLE IF NOT EXISTS user_tasks (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  user_id      VARCHAR(64)  NOT NULL,
  task_id      VARCHAR(64)  NOT NULL,
  progress     INT          NOT NULL DEFAULT 0,
  reward_claimed BOOLEAN    NOT NULL DEFAULT FALSE,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_task (user_id, task_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 每日签到记录（每天一条，连续天数由后端计算） =====
CREATE TABLE IF NOT EXISTS checkins (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  user_id      VARCHAR(64)  NOT NULL,
  checkin_date DATE         NOT NULL,                          -- 本地日期 yyyy-mm-dd
  reward_points INT         NOT NULL DEFAULT 0,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_date (user_id, checkin_date),
  KEY idx_ci_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 活动报名（关联 collections.activities） =====
CREATE TABLE IF NOT EXISTS activity_signups (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  user_id      VARCHAR(64)  NOT NULL,
  activity_id  VARCHAR(64)  NOT NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_activity (user_id, activity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 空投领取记录 =====
CREATE TABLE IF NOT EXISTS airdrop_claims (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  user_id      VARCHAR(64)  NOT NULL,
  airdrop_id   VARCHAR(64)  NOT NULL,
  amount       INT          NOT NULL DEFAULT 0,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_airdrop (user_id, airdrop_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===== 奖励种子数据（首次建表写入） =====
INSERT IGNORE INTO task_defs (id, title, title_en, descr, type, target, reward_points, sort_order) VALUES
  ('ride_daily',   '今日乘车',   'Ride today',    '今日完成 1 次乘车',   'ride',    1, 20, 1),
  ('ride_3',       '三日通勤',   '3-day commute','累计完成 3 次乘车',   'ride',    3, 50, 2),
  ('refer',        '邀请好友',   'Invite friend', '成功邀请 1 位好友',  'refer',   1, 100, 3),
  ('profile',      '完善资料',   'Complete profile','完善个人资料',     'profile', 1, 30, 4),
  ('community',    '加入社群',   'Join community', '加入官方社群',      'community',1, 10, 5),
  ('checkin_3',    '连续签到3天','3-day check-in', '连续签到 3 天',     'checkin', 3, 30, 6);


\set ON_ERROR_STOP on
\getenv catalog_password TORII_DEV_QA_PASSWORD
BEGIN;
SET LOCAL TIME ZONE 'UTC';
DO $$
BEGIN
    IF current_database() <> 'torii_db' OR inet_server_addr() IS DISTINCT FROM inet '127.0.0.1'
       OR inet_server_port() IS DISTINCT FROM 5544
       OR NOT EXISTS (SELECT 1 FROM flyway_schema_history WHERE version='24' AND success) THEN
        RAISE EXCEPTION 'Seed chỉ chạy trên Development cục bộ đã áp dụng Flyway V24.';
    END IF;
END $$;
SELECT pg_advisory_xact_lock(1414484554);
CREATE SCHEMA IF NOT EXISTS qa_catalog;
CREATE TABLE IF NOT EXISTS qa_catalog.batches (id text PRIMARY KEY, seeded_at timestamptz NOT NULL DEFAULT now());
SELECT EXISTS (SELECT 1 FROM qa_catalog.batches WHERE id='torii-development-catalog-v1') AS already_seeded \gset
\if :already_seeded
ROLLBACK;
\echo Đã có catalog QA, bỏ qua để giữ nguyên các thay đổi.
\else
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE qa_catalog.models (
    slug text PRIMARY KEY, title text NOT NULL, brand text NOT NULL, model_code text NOT NULL,
    category_id text NOT NULL, price integer NOT NULL, description text NOT NULL, specs text NOT NULL,
    illustration text NOT NULL, accent text NOT NULL, source text NOT NULL
);
\copy qa_catalog.models FROM 'scripts/data/torii-dev-models.tsv' WITH (FORMAT csv, DELIMITER E'\t', HEADER true, ENCODING 'UTF8')

CREATE TABLE qa_catalog.listings (
    product_id varchar(36) PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    slug text NOT NULL REFERENCES qa_catalog.models(slug),
    batch_id text NOT NULL REFERENCES qa_catalog.batches(id),
    image_license text NOT NULL DEFAULT 'Minh họa do Torii QA tạo; không phải ảnh tồn kho'
);
INSERT INTO qa_catalog.batches(id) VALUES ('torii-development-catalog-v1');

CREATE TEMP TABLE catalog_actors AS
SELECT actor, role, n, 'qa26-'||actor||lpad(n::text,2,'0') id,
    CASE actor
        WHEN 'seller' THEN (ARRAY['Phòng Mô Hình Hổ Phách','Góc Máy Ảnh Hạ','Gian Đồng Hồ Mộc',
            'Bàn Làm Việc Gọn','Hiệu Nhạc Dây','Tiệm Giày Nhịp Phố','Góc Điện Thoại Mây','Gian Sưu Tầm Gió'])[n]
        WHEN 'buyer' THEN (ARRAY['Minh An','Hà Linh','Tuấn Khải','An Nhiên','Thanh Mai','Quang Huy','Vy Lam','Tú Anh','Kiên Nam','Thảo Chi','Hoài Sơn','Bảo Ngọc'])[n]
        ELSE 'Nhân sự QA '||actor||' '||n
    END name
FROM (VALUES ('buyer','BUYER',12),('seller','SELLER',8),('admin','ADMIN',2),
    ('review','STAFF',1),('auction','STAFF',1),('operations','STAFF',1),('support','STAFF',1),('finance','STAFF',1)) t(actor,role,quantity)
CROSS JOIN LATERAL generate_series(1,quantity) n;

INSERT INTO users(id,name,email,password_hash,verified,active,identity_status,is_demo_account,shop_name)
SELECT id,name,actor||lpad(n::text,2,'0')||'@dev.torii.example.test',password_hash,true,true,
    CASE WHEN role='SELLER' THEN 'VERIFIED' ELSE 'NONE' END,true, CASE WHEN role='SELLER' THEN name END
FROM catalog_actors CROSS JOIN (SELECT crypt(:'catalog_password',gen_salt('bf',10)) password_hash) secret;
INSERT INTO user_roles(user_id,role) SELECT id,role FROM catalog_actors;
INSERT INTO staff_group_memberships(id,user_id,group_code,granted_by)
SELECT 'group-'||id,id,upper(actor),'qa26-admin01' FROM catalog_actors WHERE role='STAFF';
INSERT INTO identity_profiles(id,user_id,full_name,address,document_type,document_number,evidence_url,status,reviewed_at,reviewed_by)
SELECT 'identity-'||id,id,name,'Địa chỉ tổng hợp dùng kiểm thử','CCCD','QA26-NON-ID-'||n,
    '/images/qa-catalog/dw5600ue.webp','VERIFIED',now(),'qa26-review01'
FROM catalog_actors WHERE role='SELLER';
INSERT INTO buyer_addresses (id,user_id,recipient_name,phone,province,district,ward,street_address,address_type,is_default)
SELECT 'address-'||id,id,name,'0900000000','Hà Nội','Ba Đình','Điện Biên','Địa chỉ mô phỏng QA, không giao hàng','HOME',true
FROM catalog_actors WHERE role='BUYER';

CREATE TEMP TABLE catalog_products AS
WITH ranked AS (SELECT *, row_number() OVER (ORDER BY slug)::int n FROM qa_catalog.models)
SELECT 'qa26-product-'||slug||'-'||variant product_id, slug, category_id, brand, n, variant,
    'qa26-seller'||lpad((1+(n+variant-2)%8)::text,2,'0') seller,
    title||' · '||(ARRAY['Đủ phụ kiện','Có dấu sử dụng','Có hộp','Bản ký gửi','Bản sưu tầm'])[variant] name,
    description||' '||specs||'. '||(ARRAY['Bộ phụ kiện đi kèm được liệt kê theo kịch bản.','Có dấu sử dụng nhẹ trên bề mặt.',
        'Giữ hộp theo cấu hình mô phỏng.','Bản ký gửi để kiểm tra trạng thái và lịch phiên.','Hồ sơ dùng để thử định giá và lưu ký.'])[variant] body,
    '/images/qa-catalog/'||slug||'.webp' image,
    round(price*(ARRAY[1.0,0.78,1.09,0.84,0.92])[variant]/1000)*1000 price,
    (ARRAY['LIKE_NEW','VERY_GOOD','NEW','GOOD','LIKE_NEW'])[variant] condition,
    CASE WHEN variant=2 AND n%5=0 THEN 0 WHEN variant>=4 THEN 1 ELSE 4 END stock,
    CASE WHEN variant>=4 THEN 'CONSIGNMENT' ELSE 'FIXED' END kind,
    CASE WHEN variant=3 AND n%5=0 THEN 'PENDING' WHEN variant=3 AND n%5=1 THEN 'REJECTED' ELSE 'APPROVED' END moderation
FROM ranked CROSS JOIN generate_series(1,5) variant;

INSERT INTO products(id,seller_id,category_id,name,description,condition,brand,image_url,images,price,stock,kind,moderation,rejection_note)
SELECT product_id,seller,category_id,name,body,condition,brand,image,json_build_array(image)::text,price,stock,kind,moderation,
    CASE WHEN moderation='REJECTED' THEN 'Bổ sung ảnh góc còn thiếu trong kịch bản kiểm thử.' END
FROM catalog_products;
INSERT INTO qa_catalog.listings(product_id,slug,batch_id)
SELECT product_id,slug,'torii-development-catalog-v1' FROM catalog_products;
INSERT INTO staff_tasks(id,task_type,resource_id,permission_group,status)
SELECT 'qa26-review-prod-'||n,'PRODUCT_FIXED_REVIEW',product_id,'REVIEW','PENDING'
FROM catalog_products WHERE moderation='PENDING';

CREATE TEMP TABLE catalog_consignment AS
SELECT *,
    'qa26-consignment-'||n||'-'||variant request_id,
    CASE WHEN variant=5 AND n%2=0 THEN 'PREMIUM' ELSE 'ONLINE' END service,
    CASE WHEN variant=4 THEN CASE WHEN n IN (2,8) THEN 'ACTIVE' WHEN n%3=1 THEN 'ACTIVE' ELSE 'SCHEDULED' END
         ELSE (ARRAY['DRAFT','SUBMITTED','PROPOSAL_PENDING','PROPOSAL_ACCEPTED','FEE_PAID'])[1+n%5] END stage
FROM catalog_products WHERE kind='CONSIGNMENT';

INSERT INTO consignment_requests (id,product_id,seller_id,service_type,status,target_price,notes,fee_policy_status,scheduling_eligible,
    inbound_tracking_number,inbound_carrier,physical_custody)
SELECT request_id,product_id,seller,service,stage,price,'Dữ liệu tổng hợp torii-development-catalog-v1',
    CASE WHEN stage IN ('ACTIVE','SCHEDULED','FEE_PAID') THEN 'PAID' ELSE 'PENDING_POLICY' END,
    stage IN ('ACTIVE','SCHEDULED') OR (stage='FEE_PAID' AND service='ONLINE'),
    CASE WHEN stage='FEE_PAID' AND service='PREMIUM' THEN 'QA-INBOUND-'||n END,
    CASE WHEN stage='FEE_PAID' AND service='PREMIUM' THEN 'DEMO_HISTORICAL' END,false
FROM catalog_consignment;

INSERT INTO appraisal_proposals (id,consignment_request_id,version_number,status,market_valuation,starting_price,reserve_price,buy_now_price,service_fee,appraiser_id,responded_at)
SELECT 'qa26-pr-'||n||'-'||variant,request_id,1,
    CASE WHEN stage='PROPOSAL_PENDING' THEN 'SUBMITTED' ELSE 'ACCEPTED' END,
    floor(price*1.2),price,floor(price*1.15),floor(price*1.33),25000,'qa26-auction01',
    CASE WHEN stage<>'PROPOSAL_PENDING' THEN now() END
FROM catalog_consignment WHERE stage NOT IN ('DRAFT','SUBMITTED');
INSERT INTO staff_tasks (id,task_type,resource_id,permission_group,required_permission,status)
SELECT 'qa26-appraise-'||n,service||'_APPRAISAL',request_id,'AUCTION','AUCTION_APPRAISAL','PENDING'
FROM catalog_consignment WHERE variant=5 AND stage='SUBMITTED';
INSERT INTO service_fee_payments (id,consignment_request_id,fee_type,amount,status,payment_method,paid_at)
SELECT 'qa26-fee-'||n||'-'||variant,request_id,service||'_SERVICE_FEE',25000,'PAID','DEMO_HISTORICAL',now()-interval '2 days'
FROM catalog_consignment WHERE stage IN ('ACTIVE','SCHEDULED','FEE_PAID');
INSERT INTO warehouse_movements(id,product_id,movement_type,reference_id,performed_by,tracking_number,carrier,notes)
SELECT 'qa26-movement-'||n,product_id,'INBOUND_PREMIUM',request_id,seller,'QA-INBOUND-'||n,'DEMO_HISTORICAL','Hồ sơ kiểm thử, không có vận chuyển thực'
FROM catalog_consignment WHERE stage='FEE_PAID' AND service='PREMIUM';
INSERT INTO warehouse_receipts(id,consignment_request_id,product_id,received_by,condition_grade,condition_notes,discrepancy_notes,receipt_status)
SELECT 'qa26-receipt-'||n,request_id,product_id,'qa26-operations01','GOOD','Đối chiếu mô phỏng','Thiếu phụ kiện trong kịch bản kiểm thử','ON_HOLD'
FROM catalog_consignment WHERE stage='FEE_PAID' AND service='PREMIUM' AND n%4=0;
INSERT INTO staff_tasks(id,task_type,resource_id,permission_group,status)
SELECT 'qa26-inbound-'||n,'WAREHOUSE_RECEIVING',request_id,'OPERATIONS',
    CASE WHEN n%4=0 THEN 'COMPLETED' ELSE 'PENDING' END
FROM catalog_consignment WHERE stage='FEE_PAID' AND service='PREMIUM';

CREATE TEMP TABLE catalog_auctions AS
SELECT *, 'qa26-auction-'||n auction_id,
    CASE WHEN n IN (2,8) THEN 'SOLD' WHEN n%3=1 THEN 'LIVE' WHEN n%3=2 THEN 'SCHEDULED' ELSE 'UNSOLD' END auction_stage
FROM catalog_consignment WHERE variant=4;

INSERT INTO auctions(id,product_id,consignment_request_id,start_price,reserve_price,buy_now_price,min_increment,opens_at,ends_at,status,winner_id,final_price,pay_by)
SELECT auction_id,product_id,request_id,price,floor(price*1.15),floor(price*1.33),ceil(price*.05/10000)*10000,
    now()+CASE auction_stage WHEN 'SCHEDULED' THEN interval '1 day' WHEN 'LIVE' THEN interval '-1 hour' ELSE interval '-2 days' END,
    now()+CASE auction_stage WHEN 'SCHEDULED' THEN interval '2 days' WHEN 'LIVE' THEN interval '3 days' ELSE interval '-1 hour' END,
    auction_stage,CASE WHEN auction_stage='SOLD' THEN 'qa26-buyer02' END,
    CASE WHEN auction_stage='SOLD' THEN floor(price*1.33) END, CASE WHEN auction_stage='SOLD' THEN now()+interval '23 hours' END
FROM catalog_auctions;
INSERT INTO auctions(id,product_id,consignment_request_id,start_price,reserve_price,buy_now_price,min_increment,opens_at,ends_at,status)
SELECT 'qa26-relist-'||n,product_id,request_id,price,floor(price*1.15),floor(price*1.33),ceil(price*.05/10000)*10000,
    now()+interval '3 days',now()+interval '4 days','SCHEDULED'
FROM catalog_auctions WHERE auction_stage='UNSOLD';

INSERT INTO deposits(id,auction_id,buyer_id,amount,status)
SELECT 'qa26-deposit-'||n,auction_id,'qa26-buyer02',price*.1,'LOCKED' FROM catalog_auctions WHERE auction_stage='SOLD';
INSERT INTO wallets(id,user_id,available_balance,locked_balance)
SELECT 'wallet-'||id,id,20000000-coalesce(locks.total,0),coalesce(locks.total,0)
FROM catalog_actors
LEFT JOIN (SELECT buyer_id,sum(amount) total FROM deposits WHERE id LIKE 'qa26-deposit-%' GROUP BY 1) locks ON locks.buyer_id=id
WHERE role='BUYER';
INSERT INTO wallet_transactions(id,wallet_id,amount,available_delta,locked_delta,type,reference_type,reference_id)
SELECT 'first-'||id,'wallet-'||id,20000000,20000000,0,'TOPUP','DEMO_HISTORICAL','torii-development-catalog-v1'
FROM catalog_actors WHERE role='BUYER'
UNION ALL
SELECT 'ledger-'||id,'wallet-'||buyer_id,-amount,-amount,amount,'DEPOSIT_LOCK','AUCTION',auction_id
FROM deposits WHERE id LIKE 'qa26-deposit-%';
INSERT INTO winner_payment_obligations(id,auction_id,winner_id,winning_price,deposit_credited,remaining_amount,payment_deadline,status)
SELECT 'qa26-winner-'||n,auction_id,'qa26-buyer02',floor(price*1.33),price*.1,floor(price*1.33)-price*.1,now()+interval '23 hours','PENDING'
FROM catalog_auctions WHERE auction_stage='SOLD';

CREATE TEMP TABLE catalog_orders AS
WITH candidates AS (
    SELECT *, row_number() OVER (ORDER BY variant,n) seq
    FROM catalog_products WHERE kind='FIXED' AND moderation='APPROVED' AND stock>0 AND slug<>'dw5600ue'
)
SELECT *, 'qa26-order-'||seq order_id,
    'qa26-buyer'||lpad((2+(seq-1)%11)::text,2,'0') buyer,
    (ARRAY['AWAITING_SELLER','CONFIRMED','PAYMENT_PENDING','CANCELLED','DELIVERED'])[1+(seq-1)%5] stage
FROM candidates WHERE seq<=100;

INSERT INTO orders (id,buyer_id,seller_id,total,method,status,payment_status,reservation_status,reservation_expires_at,
    shipping_status,delivered_at,settlement_status,returns_status,recipient_name,recipient_phone,recipient_address,idempotency_key,order_type,
    created_at,confirmed_at,confirmed_by)
SELECT order_id,buyer,seller,price,CASE WHEN stage='PAYMENT_PENDING' THEN 'VNPAY' ELSE 'COD' END,stage,'UNPAID',
    CASE stage WHEN 'PAYMENT_PENDING' THEN 'ACTIVE' WHEN 'CANCELLED' THEN 'RELEASED' ELSE 'COMMITTED' END,
    CASE WHEN stage='PAYMENT_PENDING' THEN now()+interval '15 minutes' END,
    CASE WHEN stage='DELIVERED' THEN 'DELIVERED' ELSE 'NONE' END,
    CASE WHEN stage='DELIVERED' THEN now()-interval '1 day' END,
    CASE WHEN stage='CANCELLED' THEN 'VOID' WHEN stage='DELIVERED' AND seq%2=0 THEN 'BLOCKED' ELSE 'HELD' END,
    CASE WHEN stage='DELIVERED' AND seq%2=0 THEN 'PENDING' ELSE 'NONE' END,
    'Người nhận QA','0900000000','Địa chỉ mô phỏng, không giao hàng','torii-development-catalog-v1-'||seq,'FIXED',
    CASE WHEN stage='DELIVERED' THEN now()-interval '2 days' ELSE now() END,
    CASE WHEN stage='CONFIRMED' THEN now() WHEN stage='DELIVERED' THEN now()-interval '2 days' END,
    CASE WHEN stage IN ('CONFIRMED','DELIVERED') THEN 'SELLER' END
FROM catalog_orders;

INSERT INTO order_items(id,order_id,product_id,product_name,quantity,price,image_url)
SELECT 'qa26-item-'||seq,order_id,product_id,name,1,price,image FROM catalog_orders;
UPDATE products p SET reserved=(o.stage='PAYMENT_PENDING')::int,allocated=(o.stage IN ('AWAITING_SELLER','CONFIRMED'))::int,
    sold=(o.stage='DELIVERED')::int FROM catalog_orders o WHERE p.id=o.product_id;
INSERT INTO shipments(id,order_id,carrier,tracking_code,status,fulfillment_actor,delivered_at,notes)
SELECT 'qa26-shipment-'||seq,order_id,'DEMO_HISTORICAL','QA-26-'||seq,'DELIVERED','SELLER',now()-interval '1 day',
    'Lịch sử tổng hợp, không phải giao hàng xác nhận từ nhà cung cấp'
FROM catalog_orders WHERE stage='DELIVERED';
INSERT INTO return_requests(id,order_id,buyer_id,reason,description,status,recipient_type)
SELECT 'qa26-return-'||seq,order_id,buyer,'TRANSIT_DAMAGE','Vỏ ngoài bị móp theo kịch bản kiểm thử QA.','REQUESTED','SELLER'
FROM catalog_orders WHERE stage='DELIVERED' AND seq%2=0;
INSERT INTO staff_tasks(id,task_type,resource_id,permission_group,status)
SELECT 'qa26-return-task-'||seq,'RETURN_REVIEW','qa26-return-'||seq,'SUPPORT','PENDING'
FROM catalog_orders WHERE stage='DELIVERED' AND seq%2=0;
COMMIT;
\endif

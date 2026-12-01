-- (01/12/2026, da nguoi dung xac nhan): doi chieu dung STK/cont giua file
-- Duyet Tân va file A.Thao (ATHNK26.02.001/02.002/03.001) cho CHPNK2602001/
-- 2602002/2603001 -- nguoi dung xac nhan 3 khoan sau la CUNG 1 giao dich,
-- sua lai dung so theo A.Thao (buy=gia von that, sell=gia ban):
--   - "Ha cont khong hoa don": CHPNK2602001 buy 400k/sell 500k (von khong
--     doi, chi them ban); CHPNK2602002/2603001 buy 600k/sell 700k.
--   - "Kiem dich lay mau": ca 3 lo buy 700k/sell 1.700k.
--   - "Mo To Khai" = "Phi hai quan" tren file A.Thao (nguoi dung xac nhan
--     cung 1 khoan, ten goi khac nhau): ca 3 lo buy 1.600k/sell 4.000k.
-- Rieng Cuoc van chuyen, Phi ha cont, Thong quan to khai: nguoi dung tu
-- thanh toan (khong qua hien truong), de trong cho nguoi dung tu nhap tay.

alter table phat_sinh_chi_phi disable trigger before_psc_update;

-- CHPNK2602001
update phat_sinh_chi_phi set so_tien_da_chi = 400000, gia_ban_sell = 500000 where id = '8f6a7c78-99b8-4399-b870-3e1dc178cf3b';
update phat_sinh_chi_phi set so_tien_da_chi = 700000, gia_ban_sell = 1700000 where id = '4ca30d30-ce68-4cd7-8c2d-e154dade520f';
update phat_sinh_chi_phi set so_tien_da_chi = 1600000, gia_ban_sell = 4000000, ghi_chu = 'Mở Tờ Khai (= "Phí hải quan" theo file A.Thảo)' where id = 'b61f76b5-463d-4e1a-9c09-99d39c246f3a';

-- CHPNK2602002
update phat_sinh_chi_phi set so_tien_da_chi = 600000, gia_ban_sell = 700000 where id = 'bff37175-96b9-49c3-996f-6bd137a73b79';
update phat_sinh_chi_phi set so_tien_da_chi = 700000, gia_ban_sell = 1700000 where id = '562ff935-6000-4dcd-897f-e3ad75bce2aa';
update phat_sinh_chi_phi set so_tien_da_chi = 1600000, gia_ban_sell = 4000000, ghi_chu = 'Mở Tờ Khai (= "Phí hải quan" theo file A.Thảo)' where id = '50ccdbe0-e934-4c09-a314-0b2013a27f2a';

-- CHPNK2603001
update phat_sinh_chi_phi set so_tien_da_chi = 600000, gia_ban_sell = 700000 where id = '1712485d-dae5-4a07-8585-acd91df52058';
update phat_sinh_chi_phi set so_tien_da_chi = 700000, gia_ban_sell = 1700000 where id = '0aa08c90-dcda-4c73-9ed7-60488dc24731';
update phat_sinh_chi_phi set so_tien_da_chi = 1600000, gia_ban_sell = 4000000, ghi_chu = 'Mở Tờ Khai (= "Phí hải quan" theo file A.Thảo)' where id = '37a8cc16-c1b8-46cc-9b31-769f351805b9';

alter table phat_sinh_chi_phi enable trigger before_psc_update;

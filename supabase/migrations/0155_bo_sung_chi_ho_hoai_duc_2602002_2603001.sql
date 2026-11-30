-- (01/12/2026, da nguoi dung xac nhan): quy tac rieng cho Hoai Duc/Khanh
-- Tam -- chi phi cua CHP = chi phi hien truong Tan duyet (File Duyet.xlsx)
-- CONG THEM cac khoan hoa don chi ho (bill lai dung gia von cho khach, khong
-- loi). Dong "Bo sung gia ban theo file doi chieu A.Thao" GIU NGUYEN (do la
-- gia ban CHP, khong phai loai tru).
--
-- Bo sung 8 dong chi ho con thieu cho 2602002 (debit note 107991419910) va
-- 2603001 (debit note 108007807460), moi dong so_tien_da_chi = gia_ban_sell
-- (chi ho = thu dung gia von, khong loi). Tong 8 dong + 2 dong da co san
-- (CSHT 500k, Le phi kiem dich 220k) = dung tong debit note (20.810.000 /
-- 21.480.000).

insert into phat_sinh_chi_phi (don_hang_id, loai_chi_phi_id, so_tien_da_chi, gia_ban_sell, chi_ho, noi_bo, ghi_chu, trang_thai, ngay_phat_sinh, nguon_thanh_toan) values
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', '0e41fa3f-7e9f-460f-8ac1-0e06e279b19d', 4860000, 4860000, true, false, 'Cước vận chuyển CL - Freeze Box (65) [theo debit note 107991419910]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', 'e28fd813-e307-415c-9ae3-97b46314db06', 2030000, 2030000, true, false, 'Phí hạ cont (16704) [theo debit note 107991419910]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', 'ac48c399-da60-48cd-b431-daf0686f9242', 1700000, 1700000, true, false, 'Kiểm dịch lấy mẫu (hóa đơn chi hộ) [theo debit note 107991419910]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', 'e28fd813-e307-415c-9ae3-97b46314db06', 500000, 500000, true, false, 'Hạ cont không hóa đơn (hóa đơn chi hộ) [theo debit note 107991419910]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', '557bd5bb-f4b6-4116-8863-a3ae59721093', 1000000, 1000000, true, false, 'Bốc xếp [theo debit note 107991419910]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', 'bd897c90-9280-40ed-bd9d-597d79728dda', 3000000, 3000000, true, false, 'Kiểm Hóa [theo debit note 107991419910]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', 'd4ba7374-9dff-4880-b8ae-a5d45350a7d7', 3000000, 3000000, true, false, 'Thông quan tờ khai [theo debit note 107991419910]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', 'd4ba7374-9dff-4880-b8ae-a5d45350a7d7', 4000000, 4000000, true, false, 'Phí hải quan [theo debit note 107991419910]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', '0e41fa3f-7e9f-460f-8ac1-0e06e279b19d', 4968000, 4968000, true, false, 'Cước vận chuyển CL - Freeze Box (67) [theo debit note 108007807460]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', 'e28fd813-e307-415c-9ae3-97b46314db06', 2592000, 2592000, true, false, 'Phí hạ cont (80609) [theo debit note 108007807460]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', 'ac48c399-da60-48cd-b431-daf0686f9242', 1700000, 1700000, true, false, 'Kiểm dịch lấy mẫu (hóa đơn chi hộ) [theo debit note 108007807460]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', 'e28fd813-e307-415c-9ae3-97b46314db06', 500000, 500000, true, false, 'Hạ cont không hóa đơn (hóa đơn chi hộ) [theo debit note 108007807460]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', '557bd5bb-f4b6-4116-8863-a3ae59721093', 1000000, 1000000, true, false, 'Bốc xếp [theo debit note 108007807460]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', 'bd897c90-9280-40ed-bd9d-597d79728dda', 3000000, 3000000, true, false, 'Kiểm Hóa [theo debit note 108007807460]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', 'd4ba7374-9dff-4880-b8ae-a5d45350a7d7', 3000000, 3000000, true, false, 'Thông quan tờ khai [theo debit note 108007807460]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', 'd4ba7374-9dff-4880-b8ae-a5d45350a7d7', 4000000, 4000000, true, false, 'Phí hải quan [theo debit note 108007807460]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty');

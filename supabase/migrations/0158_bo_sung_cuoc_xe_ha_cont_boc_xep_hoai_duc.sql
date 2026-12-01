-- (01/12/2026, da nguoi dung xac nhan)
-- - "Boc xep": gia ban = gia von = 500.000d (KHONG lay cot sell cua A.Thao
--   1.000.000d theo chi dinh rieng cua nguoi dung).
-- - "Cuoc van chuyen", "Phi ha cont": nguoi dung (chu, khong phai hien
--   truong) tu thanh toan -- them vao dang chi ho (chi_ho=true), khong gan
--   hien truong/Tan, lay dung buy/sell theo file A.Thao.
-- "Thong quan to khai" VAN de trong nhu da thong nhat truoc do.

insert into phat_sinh_chi_phi (don_hang_id, loai_chi_phi_id, so_tien_da_chi, gia_ban_sell, chi_ho, noi_bo, ghi_chu, trang_thai, ngay_phat_sinh, nguon_thanh_toan) values
  ('deab6013-ce88-49f1-8a1b-fbbb9718632f', '557bd5bb-f4b6-4116-8863-a3ae59721093', 500000, 500000, true, false, 'Bốc xếp [A.Thảo ATHNK26.02.001, giá bán = giá vốn theo chỉ định]', 'Đã duyệt', '2026-02-13', 'Tài khoản công ty'),
  ('deab6013-ce88-49f1-8a1b-fbbb9718632f', '0e41fa3f-7e9f-460f-8ac1-0e06e279b19d', 4852000, 4968000, true, false, 'Cước vận chuyển CL - Freeze Box [A.Thảo ATHNK26.02.001, công ty tự thanh toán]', 'Đã duyệt', '2026-02-13', 'Tài khoản công ty'),
  ('deab6013-ce88-49f1-8a1b-fbbb9718632f', 'e28fd813-e307-415c-9ae3-97b46314db06', 2030000, 2030000, true, false, 'Phí hạ cont [A.Thảo ATHNK26.02.001, công ty tự thanh toán]', 'Đã duyệt', '2026-02-13', 'Tài khoản công ty'),
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', '557bd5bb-f4b6-4116-8863-a3ae59721093', 500000, 500000, true, false, 'Bốc xếp [A.Thảo ATHNK26.02.002, giá bán = giá vốn theo chỉ định]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', '0e41fa3f-7e9f-460f-8ac1-0e06e279b19d', 4852000, 4860000, true, false, 'Cước vận chuyển CL - Freeze Box (65) [A.Thảo ATHNK26.02.002, công ty tự thanh toán]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('152042e2-d848-416f-b6b4-90f347e2dfc9', 'e28fd813-e307-415c-9ae3-97b46314db06', 2030000, 2030000, true, false, 'Phí hạ cont (16704) [A.Thảo ATHNK26.02.002, công ty tự thanh toán]', 'Đã duyệt', '2026-02-14', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', '557bd5bb-f4b6-4116-8863-a3ae59721093', 500000, 500000, true, false, 'Bốc xếp [A.Thảo ATHNK26.03.001, giá bán = giá vốn theo chỉ định]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', '0e41fa3f-7e9f-460f-8ac1-0e06e279b19d', 4712000, 4968000, true, false, 'Cước vận chuyển CL - Freeze Box (67) [A.Thảo ATHNK26.03.001, công ty tự thanh toán]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty'),
  ('83af2c9b-dfd5-4ccd-a4e0-575a172ed964', 'e28fd813-e307-415c-9ae3-97b46314db06', 2592000, 2592000, true, false, 'Phí hạ cont (80609) [A.Thảo ATHNK26.03.001, công ty tự thanh toán]', 'Đã duyệt', '2026-03-01', 'Tài khoản công ty');

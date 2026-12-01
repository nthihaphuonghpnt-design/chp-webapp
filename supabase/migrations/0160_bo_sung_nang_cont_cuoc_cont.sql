-- (01/12/2026, da nguoi dung xac nhan): bo sung 2 khoan chi ho con thieu
-- theo file A.Thao -- "Nang cont" (CHPNK2509004/2509005) va "Cuoc cont"
-- (CHPNK2510003). "Hoa don xet nghiem vien y te" cho CHPNK2510002 da co
-- san dung tu truoc (1 dong gop 2.100.000d = dung 2x1.050.000d), khong can
-- them.

insert into phat_sinh_chi_phi (don_hang_id, loai_chi_phi_id, so_tien_da_chi, gia_ban_sell, chi_ho, noi_bo, ghi_chu, trang_thai, ngay_phat_sinh, nguon_thanh_toan) values
  ('fc80ff97-879e-4a0c-b9e0-005a7102ed83', '21cb6718-8ccc-46ca-85ec-98046f06440a', 2400000, 2400000, true, false, 'Nâng cont (358268) [A.Thảo ATHNK25.09.004]', 'Đã duyệt', '2025-09-01', 'Tài khoản công ty'),
  ('e7f22187-6702-484f-940e-d039d424b7ef', '21cb6718-8ccc-46ca-85ec-98046f06440a', 2400000, 2400000, true, false, 'Nâng cont (128410) [A.Thảo ATHNK25.09.005]', 'Đã duyệt', '2025-09-01', 'Tài khoản công ty'),
  ('5fa31c60-4305-407d-947c-81402c5bfd3e', '21cb6718-8ccc-46ca-85ec-98046f06440a', 4500000, 4500000, true, false, 'Cược cont [A.Thảo ATHNK25.10.003]', 'Đã duyệt', '2025-10-01', 'Tài khoản công ty');

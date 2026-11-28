-- ============================================================================
-- (28/11/2026, da nguoi dung xac nhan): bo sung cac lo hang moi co trong file
-- "J:\My Drive\KHACH\THEO DOI LO HANG CHP.xlsx" (sheet "Theo doi hang") nhung
-- chua co trong he thong. Doi chieu toan bo 131 dong cua sheet voi don_hang
-- (so_don_hang like 'CHPNK26%'/'CHPXK26%') thay thieu 7 don (1 don thu 8,
-- CHPXK2611015, khong co ngay/du lieu gi khac nen KHONG tao, de nguoi dung
-- bo sung sau).
--
-- Du lieu trong sheet con so sai (chua co chi phi/hop dong) — chi tao don
-- hang + 2 dong tam ung da ghi ro so tien trong cot "UNG TIEN". Nguoi nhan
-- tam ung gan dinh la Huynh Thanh Tan (nguoi phu trach Hien truong duy nhat).
-- ============================================================================

insert into don_hang (so_don_hang, khach_hang_id, loai_don_hang, ngay_len_don, ghi_chu_van_chuyen) values
  ('CHPXK2609011', '6dfe2415-310c-42ca-9f63-15f86ef844b0', 'Xuất', '2026-09-24', 'Hàng lẻ. Nhập bổ sung từ sheet Theo dõi lô hàng CHP (file ghi nhầm số thành CHPXK26090011).'),
  ('CHPNK2611009', '0cc65291-90e5-4bef-a37a-788dc29f7e44', 'Nhập', '2026-11-13', 'SP Ngâm. Cont TLLU3591752. Nhập bổ sung từ sheet Theo dõi lô hàng CHP.'),
  ('CHPXK2611010', '077b257f-8703-46d9-8804-503a0b338e27', 'Xuất', '2026-11-17', 'Nhập bổ sung từ sheet Theo dõi lô hàng CHP.'),
  ('CHPNK2611011', '1f769fa7-0073-46b2-b09b-2be81ed1332b', 'Nhập', '2026-11-19', 'Nho-sung. Cont HLXU3756267. Nhập bổ sung từ sheet Theo dõi lô hàng CHP.'),
  ('CHPNK2611012', '0cc65291-90e5-4bef-a37a-788dc29f7e44', 'Nhập', '2026-11-19', 'Macca, hàng lẻ. Nhập bổ sung từ sheet Theo dõi lô hàng CHP.'),
  ('CHPNK2611013', '1f769fa7-0073-46b2-b09b-2be81ed1332b', 'Nhập', '2026-11-19', '15 loại. Nhập bổ sung từ sheet Theo dõi lô hàng CHP.'),
  ('CHPXK2611014', 'e1d8599c-eefe-4307-9333-b5ad9ab08997', 'Xuất', '2026-11-25', 'Nhập bổ sung từ sheet Theo dõi lô hàng CHP. Cột TT ghi "Thọ Trường" — chưa rõ ý nghĩa, cần người dùng xác nhận thêm.');

insert into tam_ung_giai_chi (loai, ngay_thuc_hien, doi_tuong, nhan_vien_id, so_tien, trang_thai, nguoi_de_nghi_id, don_hang_id, phuong_thuc, ghi_chu)
select 'Tạm ứng', '2026-11-17', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 15000000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', id, 'Tiền mặt', 'Theo cột "Ứng tiền" trong sheet Theo dõi lô hàng CHP, dòng CHPXK2611010.'
from don_hang where so_don_hang = 'CHPXK2611010';

insert into tam_ung_giai_chi (loai, ngay_thuc_hien, doi_tuong, nhan_vien_id, so_tien, trang_thai, nguoi_de_nghi_id, don_hang_id, phuong_thuc, ghi_chu)
select 'Tạm ứng', '2026-11-25', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 17000000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', id, 'Tiền mặt', 'Theo cột "Ứng tiền" trong sheet Theo dõi lô hàng CHP, dòng CHPXK2611014 (cột TT ghi "Thọ Trường" — chưa rõ).'
from don_hang where so_don_hang = 'CHPXK2611014';

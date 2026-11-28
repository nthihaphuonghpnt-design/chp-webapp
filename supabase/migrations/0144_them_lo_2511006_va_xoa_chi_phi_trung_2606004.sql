-- ============================================================================
-- (28/11/2026, da nguoi dung xac nhan)
-- ============================================================================

-- 1) CHPNK2511006: tao don hang con thieu ma 1 dong tam ung tu truoc (ghi
-- "CO LO CHUA TON TAI TRONG HE THONG") dang tham chieu toi. Chua ro khach
-- hang/chi tiet, tao voi thong tin toi thieu, gan lai tam ung vao, cho nguoi
-- dung bo sung them neu co du lieu.
insert into don_hang (so_don_hang, loai_don_hang, ngay_len_don, ghi_chu_van_chuyen)
values ('CHPNK2511006', 'Nhập', '2025-11-26', 'Tạo bổ sung do có dòng tạm ứng 26/11/2025 tham chiếu lô này nhưng chưa từng được tạo trong hệ thống. Chưa rõ khách hàng/chi tiết — cần bổ sung khi có dữ liệu.');

update tam_ung_giai_chi set don_hang_id = (select id from don_hang where so_don_hang = 'CHPNK2511006')
where id = '2f647f94-9b98-4663-9903-a017e51cd2e1';

-- 2) CHPNK2606004: xoa 5 dong chi phi bi nhap trung y het (cung noi dung,
-- cung so tien, nhap 2 lan cach nhau ~90 giay) — xem bao cao truoc, da
-- nguoi dung xac nhan la trung thuc.
delete from phat_sinh_chi_phi where id in (
  'c763cd75-84f5-4bb7-b317-82be64dc93d0',
  '1227f36d-280b-403a-966f-31cb289f0307',
  '1339d4c9-1963-4bf7-aeaf-d3761a08b7d1',
  'aaaaeacc-cc0a-4664-98ea-ad872662c0d0',
  'fd76f812-1d8e-4c49-9083-7a83321d86d9'
);

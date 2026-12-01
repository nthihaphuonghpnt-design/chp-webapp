-- (01/12/2026, da nguoi dung xac nhan so lieu that tu lich su giao dich):
-- tach not 4 dong tam ung gop con lai.
--
-- 1) "03.007 + 03.008" 16.400.000d: nguoi dung xac nhan MOI file dung
--    8.200.000d (khong phai chia doi 1 giao dich 8.2tr) -- dong hien co
--    (8.200.000, gan CHPNK2503008) giu nguyen, them 8.200.000 cho
--    CHPNK2503007, xoa dong gop.
-- 2) "01.003 + 01.004" 2.000.000d (10/01/2026): 01.003=1tr, 01.004=1tr.
-- 3) "01.003 + 01.005 + 01.006" 5.000.000d (20/01/2026): 01.003=2tr,
--    01.005=1tr, 01.006=2tr.
-- 4) "04.001 + 04.002" 1.200.000d (08/04/2026): 04.001=400k, 04.002=800k.

delete from tam_ung_giai_chi where id in (
  '537c946e-38da-465b-8239-9edb60a6463b',
  'aa65041a-1349-41f2-a44e-dbe01988068c',
  'aab6906c-43ce-4d52-be3f-bb9a2071409c',
  'c523ebcf-40fc-41e0-93e7-11dce9b9d9f0'
);

insert into tam_ung_giai_chi (loai, ngay_thuc_hien, doi_tuong, nhan_vien_id, so_tien, trang_thai, nguoi_de_nghi_id, don_hang_id, phuong_thuc, ghi_chu) values
  ('Tạm ứng', '2025-03-24', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 8200000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', 'db587e6d-7faa-4576-a043-cda68dd94451', 'Tiền mặt', 'Chuyển tiền ngân hàng tạm ứng file 03.007 (tách từ giao dịch chung với CHPNK2503008)'),
  ('Tạm ứng', '2026-01-10', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 1000000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', 'b4743a58-5b65-4556-9ffd-5e93feee400d', 'Tiền mặt', 'Chuyển tiền ngân hàng tạm ứng file 01.003 (tách từ giao dịch chung với CHPNK2601004)'),
  ('Tạm ứng', '2026-01-10', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 1000000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', '483b86b2-e8f0-458e-8059-e7416680960d', 'Tiền mặt', 'Chuyển tiền ngân hàng tạm ứng file 01.004 (tách từ giao dịch chung với CHPNK2601003)'),
  ('Tạm ứng', '2026-01-20', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 2000000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', 'b4743a58-5b65-4556-9ffd-5e93feee400d', 'Tiền mặt', 'Chuyển tiền ngân hàng tạm ứng file 01.003 (tách từ giao dịch chung với CHPNK2601005/2601006)'),
  ('Tạm ứng', '2026-01-20', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 1000000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', 'd56666c2-fcb8-4288-9fea-14ea0c7c2aa1', 'Tiền mặt', 'Chuyển tiền ngân hàng tạm ứng file 01.005 (tách từ giao dịch chung với CHPNK2601003/2601006)'),
  ('Tạm ứng', '2026-01-20', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 2000000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', 'ae1a5bd9-fee0-4e45-90e0-412afab87e80', 'Tiền mặt', 'Chuyển tiền ngân hàng tạm ứng file 01.006 (tách từ giao dịch chung với CHPNK2601003/2601005)'),
  ('Tạm ứng', '2026-04-08', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 400000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', 'cfc5c411-82c0-498f-99ed-1bcc4bb7a576', 'Tiền mặt', 'Chuyển tiền ngân hàng tạm ứng file 04.001 (tách từ giao dịch chung với CHPNK2604002)'),
  ('Tạm ứng', '2026-04-08', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 800000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', 'fd74a130-550c-455e-be70-5dffd80e5578', 'Tiền mặt', 'Chuyển tiền ngân hàng tạm ứng file 04.002 (tách từ giao dịch chung với CHPNK2604001)');

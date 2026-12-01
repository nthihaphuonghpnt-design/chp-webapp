-- (01/12/2026): doi chieu 9 dong tam ung gop (don_hang_id null) con lai voi
-- cac dong co ma giao dich ngan hang cu the da ton tai rieng -- phat hien
-- 4 dong gop la TRUNG LAP (da co ban ghi dung rieng tung lo o noi khac,
-- khop chinh xac so tien), xoa:
--   - "CHPNK2602002 + CHPNK2602004" 6.000.000d -- 2602002 da co 3.000.000
--     (dung File Duyet) + 2602004 da co 4.500.000 (2 dong bank ref rieng).
--   - "CHPNK2605003 + CHPNK2605004" 8.000.000d -- ca 2 lo da co dong
--     "GN ung doi chieu 38 lo" rieng dung so (4tr + 34tr, nguoi dung da
--     xac nhan 2605003 chi ung 4tr).
--   - "CHPNK2605007 + CHPNK2605008" 4.000.000d -- da co 2 dong "GN ung doi
--     chieu 38 lo" rieng 2.000.000 moi lo, cong dung bang 4.000.000.
--   - "Tan tam ung intech 05/002, 05/003" 1.800.000d -- 2505002/2505003 da
--     co dong "UNG theo Bang ke" rieng dung so (2.5tr + 1tr, da xac nhan).
--
-- Rieng "CHPNK2512004+2512005+2512006" 9.000.000d: dong bank ref hien co
-- (3.000.000, gan cho 2512005) ghi ro giao dich nay chia deu cho ca 3 file
-- -- tuc 3.000.000/lo. Xoa dong gop, them 3.000.000 cho 2512004 va 2512006
-- (2512005 giu nguyen dong da co). Ghi chu khong chua so tai khoan/ma giao
-- dich ngan hang cu the (tranh dua thong tin nhay cam vao lich su git).

delete from tam_ung_giai_chi where id in (
  'c77c7144-a2ea-4647-a8df-5019799b0fa8',
  '58b6613e-4dcc-4291-92ce-6a7a1e1882c1',
  'e498bf86-c8e5-4948-bd08-e54e97e64501',
  'd60bdd6d-fef2-4a27-b0aa-21bf63c00734',
  '56f17c7b-220f-459b-aa8e-e68c73be1bb5'
);

insert into tam_ung_giai_chi (loai, ngay_thuc_hien, doi_tuong, nhan_vien_id, so_tien, trang_thai, nguoi_de_nghi_id, don_hang_id, phuong_thuc, ghi_chu) values
  ('Tạm ứng', '2025-12-27', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 3000000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', 'a93d7327-65c7-4a74-bf1d-80670e883a22', 'Tiền mặt', 'Tách từ giao dịch ngân hàng chung TAM UNG FILE 12.004,005,006 CTY HOAI DUC (xem chi tiết dòng CHPNK2512005 cùng ngày)'),
  ('Tạm ứng', '2025-12-27', 'Nhân viên', '18843aac-205c-4346-8d3b-0778cce25006', 3000000, 'Đã duyệt', '18843aac-205c-4346-8d3b-0778cce25006', '00824b6d-ea42-4736-ac92-b24766ebbfb7', 'Tiền mặt', 'Tách từ giao dịch ngân hàng chung TAM UNG FILE 12.004,005,006 CTY HOAI DUC (xem chi tiết dòng CHPNK2512005 cùng ngày)');

-- (28/11/2026, da nguoi dung xac nhan): CHPNK2511006 — khach_hang_id (L&E
-- Viet Nam, gan o 0145) la khach THUC su chi ho chi phi, nhung hoa don BAN
-- RA cua lo nay xuat cho SAO MAY — dung dung "khach_hang_dich_vu_id" (xem
-- src/lib/nhomKhach.ts: khachXuatDichVu) de ghi nhan khach nhan hoa don dich
-- vu rieng, khac voi khach_hang_id goc.

alter table don_hang disable trigger before_don_hang_update;

update don_hang set khach_hang_dich_vu_id = '6dfe2415-310c-42ca-9f63-15f86ef844b0'
where so_don_hang = 'CHPNK2511006';

alter table don_hang enable trigger before_don_hang_update;

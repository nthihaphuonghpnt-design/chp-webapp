-- (01/12/2026, da nguoi dung xac nhan): CHPNK2601009 (Thien An - QT) thuc ra
-- la don XUAT, khong phai Nhap -- debit note goc ghi ro "Debit No:
-- CHPXK202601009". Chi phi/hoa don (C26TAA-8) da dung so tien, chi can sua
-- ma + loai don.

alter table don_hang disable trigger before_don_hang_update;

update don_hang set so_don_hang = 'CHPXK2601009', loai_don_hang = 'Xuất'
where so_don_hang = 'CHPNK2601009';

alter table don_hang enable trigger before_don_hang_update;

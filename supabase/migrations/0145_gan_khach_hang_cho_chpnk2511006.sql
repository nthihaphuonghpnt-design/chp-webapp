-- (28/11/2026, da nguoi dung xac nhan): CHPNK2511006 (tao o migration 0144,
-- luc do chua ro khach hang) la cua khach "L&E Viet Nam" (nguoi dung nho lai
-- da tung xac nhan, lo nay lam cung nhom voi Sao May).

alter table don_hang disable trigger before_don_hang_update;

update don_hang set khach_hang_id = 'cadcf78a-ec10-4f7e-b795-faeaf7472f5c'
where so_don_hang = 'CHPNK2511006';

alter table don_hang enable trigger before_don_hang_update;

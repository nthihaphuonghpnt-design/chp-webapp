-- ============================================================================
-- (28/11/2026, da nguoi dung xac nhan): nhan vien "Thao" (phong ban Hien
-- truong, tao luc 19/11/2026 cung luc voi dot nhap du lieu lich su 221 lo) la
-- NHAN VIEN AO — khong co thuc. Tra trong file nguon (J:\My Drive\THEO DOI
-- HANG.xlsx, sheet "HOAI DUC") thay cum "...ma Thuan Thanh Thao" la TEN KHO
-- HANG ("Kho Hoan Vu - ma Thuan Thanh Thao", "kho Van Dat ma Thuan Thanh
-- Thao"), bi doc nham thanh ten nguoi luc nhap du lieu cu, trong khi nguoi
-- phu trach thuc trong cung cac dong do la "Tan" (Huynh Thanh Tan).
--
-- Gop toan bo du lieu gan nham ve "Thao" tro lai Huynh Thanh Tan, roi xoa
-- nhan vien ao. Da kiem tra TOAN BO foreign key tro ve nhan_vien (qua
-- pg_constraint) truoc khi gop — chi co 4 noi tham chieu toi id cua "Thao":
-- phat_sinh_chi_phi.nguoi_nhap_id (92 dong), don_hang.hien_truong_phu_trach_id
-- (41 don), lich_nhac_nho.nguoi_phu_trach_id (41 dong, lich nhac tu dong sinh
-- theo don_hang o tren) va hop_dong_nhan_vien (1 dong rong "Chua co hop dong",
-- tu dong sinh kem nhan vien, khong phai du lieu that).
-- ============================================================================

-- enforce_phat_sinh_chi_phi_update() / enforce_don_hang_update() chan UPDATE
-- tu phien khong co current_phong_ban() (chay qua migration/admin) — tat tam
-- 2 trigger nay rieng cho cau lenh sua du lieu hanh chinh nay roi bat lai ngay.
alter table phat_sinh_chi_phi disable trigger before_psc_update;

update phat_sinh_chi_phi set nguoi_nhap_id = '18843aac-205c-4346-8d3b-0778cce25006'
where nguoi_nhap_id = '34b86bd9-db54-44c9-8514-001a720f64f2';

alter table phat_sinh_chi_phi enable trigger before_psc_update;

alter table don_hang disable trigger before_don_hang_update;

update don_hang set hien_truong_phu_trach_id = '18843aac-205c-4346-8d3b-0778cce25006'
where hien_truong_phu_trach_id = '34b86bd9-db54-44c9-8514-001a720f64f2';

alter table don_hang enable trigger before_don_hang_update;

update lich_nhac_nho set nguoi_phu_trach_id = '18843aac-205c-4346-8d3b-0778cce25006'
where nguoi_phu_trach_id = '34b86bd9-db54-44c9-8514-001a720f64f2';

delete from hop_dong_nhan_vien where nhan_vien_id = '34b86bd9-db54-44c9-8514-001a720f64f2';

delete from nhan_vien where id = '34b86bd9-db54-44c9-8514-001a720f64f2';

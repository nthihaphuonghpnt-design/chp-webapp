-- (28/11/2026, da nguoi dung xac nhan): 2 dong thue ngoai Mai Tho Truong
-- (migration 0140) la thanh toan dich vu DA XONG, khong phai tam ung/mot
-- phan — chot tinh_trang_thanh_toan = 'Da du' va so_tien_da_thanh_toan =
-- du so tien.

alter table don_thue_ngoai disable trigger before_dtn_update;

update don_thue_ngoai set tinh_trang_thanh_toan = 'Đã đủ', so_tien_da_thanh_toan = so_tien_da_chi
where doi_tac_thue_ngoai_id = '563213f9-09fd-459c-92a1-ac4fe73403fd';

alter table don_thue_ngoai enable trigger before_dtn_update;

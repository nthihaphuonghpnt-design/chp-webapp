-- ============================================================================
-- (28/11/2026, da nguoi dung xac nhan): sua lai 2 dong "Ung tien" 15tr
-- (CHPXK2611010) va 17tr (CHPXK2611014) trong migration 0139 — luc dau gan
-- nham thanh tam ung noi bo cho Huynh Thanh Tan, nhung nguoi dung xac nhan
-- day la tien ung cho BEN THU 3 "Mai Tho Truong" (da co san trong danh muc
-- doi_tac_thue_ngoai, id 563213f9-09fd-459c-92a1-ac4fe73403fd) — khong phai
-- nhan vien noi bo, nen khong the dung tam_ung_giai_chi (doi_tuong chi nhan
-- 'Nhan vien'/'Tai xe'/'Khach hang'). Chuyen sang don_thue_ngoai.
-- ============================================================================

delete from tam_ung_giai_chi where id in ('95b0bfbc-a75d-4bb3-8987-b17a614de273', '3d8809f3-775c-42d5-8ae9-e0008dfedc61');

insert into don_thue_ngoai (don_hang_id, loai_dich_vu_thue, doi_tac_thue_ngoai_id, noi_dung, so_tien_da_chi, tinh_trang_thanh_toan, ngay_thue, trang_thai, phuong_thuc_thanh_toan, nguon_thanh_toan)
select id, 'Dịch vụ bên thứ 3 khác', '563213f9-09fd-459c-92a1-ac4fe73403fd', 'Ứng tiền theo sheet Theo dõi lô hàng CHP — chưa rõ chi tiết dịch vụ, cần Kế toán xác nhận/bổ sung.', 15000000, 'Một phần', '2026-11-17', 'Đã duyệt', 'Tiền mặt', 'Tiền mặt'
from don_hang where so_don_hang = 'CHPXK2611010';

insert into don_thue_ngoai (don_hang_id, loai_dich_vu_thue, doi_tac_thue_ngoai_id, noi_dung, so_tien_da_chi, tinh_trang_thanh_toan, ngay_thue, trang_thai, phuong_thuc_thanh_toan, nguon_thanh_toan)
select id, 'Dịch vụ bên thứ 3 khác', '563213f9-09fd-459c-92a1-ac4fe73403fd', 'Ứng tiền theo sheet Theo dõi lô hàng CHP — chưa rõ chi tiết dịch vụ, cần Kế toán xác nhận/bổ sung.', 17000000, 'Một phần', '2026-11-25', 'Đã duyệt', 'Tiền mặt', 'Tiền mặt'
from don_hang where so_don_hang = 'CHPXK2611014';

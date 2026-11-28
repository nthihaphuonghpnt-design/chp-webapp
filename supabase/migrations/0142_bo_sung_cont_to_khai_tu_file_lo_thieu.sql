-- ============================================================================
-- (28/11/2026): bo sung so cont / so to khai cho cac lo thieu, doi chieu tu
-- file nguoi dung gui "lo_thieu_da_dien.xlsx" (sheet "Lo thieu - da dien").
-- Chi ap dung cho cac lo DB con dang thieu that (chua co du lieu) va khong
-- xung dot voi du lieu da co san. 2 lo CHPNK2505004 / CHPNK2505007 co to_khai
-- DA CO SAN trong DB nhung KHAC voi so tim duoc tu debit note — KHONG sua,
-- de nguoi dung xac nhan rieng (xem ghi chu bao cao).
--
-- SUA NGAY SAU KHI CHAY: dong CHPXK2610008 / so_to_khai 108715753310 ban dau
-- co trong migration nay la SAI — file debit note nguon ("SAO MAY FILE
-- CHPNK26010011.xlsx") thuc ra thuoc ve CHPNK2610011 (da co san 2 cont +
-- to_khai nay tu truoc), khong phai CHPXK2610008. Da xoa ngay dong insert
-- sai nay (xoa thu cong tai DB, khong con trong file nay).
-- ============================================================================

insert into don_hang_container (don_hang_id, so_cont) values
  ('48539f74-f8dc-4414-a800-74c48d9e6542', 'TLLU4860096'),
  ('10a279bb-9a02-44bb-9272-b09de18f4287', 'TEMU5812701');

insert into to_khai_hai_quan (don_hang_id, so_to_khai, ai_dong_thue, trang_thai) values
  ('483b86b2-e8f0-458e-8059-e7416680960d', '107876033420', 'Khách hàng tự đóng', 'Đang mở tờ khai'),
  ('53a4f70c-d31a-411e-8395-521bac67a45b', '308817245350', 'Khách hàng tự đóng', 'Đang mở tờ khai'),
  ('ab403158-49dd-48ca-829a-4ae7505f4080', '108740660231', 'Khách hàng tự đóng', 'Đang mở tờ khai'),
  ('20a3fcbf-ca8a-4535-933d-d5d834eea08b', '308878221910', 'Khách hàng tự đóng', 'Đang mở tờ khai'),
  ('3de28eab-7d5c-4ad2-a5e4-837269e9251e', '308903369850', 'Khách hàng tự đóng', 'Đang mở tờ khai'),
  ('13ea6d8b-8a11-48f1-b748-b484ba57d61d', '308918789010', 'Khách hàng tự đóng', 'Đang mở tờ khai'),
  ('13ea6d8b-8a11-48f1-b748-b484ba57d61d', '308927243830', 'Khách hàng tự đóng', 'Đang mở tờ khai'),
  ('13ea6d8b-8a11-48f1-b748-b484ba57d61d', '308927777120', 'Khách hàng tự đóng', 'Đang mở tờ khai'),
  ('2272453c-5ec1-464d-a5aa-a2ba1925488d', '308940458210', 'Khách hàng tự đóng', 'Đang mở tờ khai'),
  ('73a2c539-264a-41c2-95d5-49cace993837', '309033042640', 'Khách hàng tự đóng', 'Đang mở tờ khai'),
  ('73a2c539-264a-41c2-95d5-49cace993837', '309033085230', 'Khách hàng tự đóng', 'Đang mở tờ khai');

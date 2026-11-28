-- (28/11/2026, da nguoi dung xac nhan): CHPNK2505007 la lo NHAP (NK) nhung
-- to_khai dang luu la "307390357060" (dau 3 = quy uoc so to khai hang XUAT)
-- — gan sai tu truoc. So dung (dau 1 = NHAP) la "107202941640", tim duoc tu
-- debit note NTS FILE 05007, kem so cont FSCU5792595 (truoc do chua co).

update to_khai_hai_quan set so_to_khai = '107202941640'
where id = 'cde15313-f789-4d03-82fb-da1a6215e668';

insert into don_hang_container (don_hang_id, so_cont) values
  ('4638cd54-1739-4c84-823a-90fe88a81f0e', 'FSCU5792595');

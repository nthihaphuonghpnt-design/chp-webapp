-- (01/12/2026, da nguoi dung xac nhan): CHPNK2605003 -- doi chieu voi debit
-- note ban ra (Tong thanh toan 6.957.394d: Cuoc van chuyen 918.000 + Phi
-- dich vu 3.780.000 + Thue 2.205.541 chi ho + HD luu kho(61785) 53.853 chi
-- ho), phat hien 2 dong thua/sai trong phat_sinh_chi_phi:
--   - "Boc xep" 100.000d -- khong co trong ca bang ke giay lan debit note.
--   - "hd luu kho" 53.000d (chu thuong, khong phai chi ho, gia ban=0) --
--     khong khop gi voi debit note; dong dung la "HD luu kho" 53.853d
--     (chi ho=true, khop chinh xac HD luu kho (61785) tren debit note).

delete from phat_sinh_chi_phi where id in (
  'cb414cbd-3de0-47a7-9f75-e2500a519f6d',
  '7d275447-90ad-4418-a9d8-08a676a8fcf1'
);

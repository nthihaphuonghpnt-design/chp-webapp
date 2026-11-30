-- (01/12/2026, da nguoi dung xac nhan)

-- CHPNK2605006: tong that la 3.000.000d ngay 27/05 (dung dong "CK ngan hang
-- tam ung", co ngay chinh xac). Dong "GN ung doi chieu 38 lo" 3.000.000d
-- (ngay 01/05 -- ngay mac dinh, khong chinh xac) la trung, xoa.
delete from tam_ung_giai_chi where id = 'dd54e9ac-d1d3-42e8-b406-3324b79babc6';

-- CHPNK2605009: thuc te ung 2 lan 6.000.000d, CA HAI DEU ngay 30/05/2026,
-- tong dung 12.000.000d. Dong "GN ung doi chieu 38 lo" 12.000.000d da dung
-- TONG nhung sai ngay (29/05 thay vi 30/05) -- sua lai ngay. Dong rieng
-- "SMB-TkThe..." 6.000.000d chi la 1 trong 2 lan ung da nam trong tong 12tr
-- do -- bi dem trung, xoa.
update tam_ung_giai_chi set ngay_thuc_hien = '2026-05-30'
where id = 'ab4ce306-3cae-43fa-9ad9-f96c8186aa1f';

delete from tam_ung_giai_chi where id = 'e629adff-f722-48b3-b6fc-10622a949ae2';

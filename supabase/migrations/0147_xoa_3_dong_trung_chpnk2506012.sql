-- (01/12/2026, da nguoi dung xac nhan): CHPNK2506012 (Hoai Duc, Trau 12 Duoi
-- 1) chi co 7 dong chi phi that theo Bang ke thanh toan goc (File Duyet.xlsx,
-- sheet 06.012), tong 4.214.000d, khop dung voi Ung 6.000.000d / Con lai
-- 1.786.000d. He thong dang co du 3 dong khong thuoc lo nay:
--   - "Mo tk( giu luong )" 1.500.000d -- da co ban dung o CHPNK2606012
--   - "Thanh ly, giam sat, kho, xe nang" 200.000d -- da co ban dung o CHPNK2606015
--   - "Hd luu kho DACA0FE8ED339349" 1.392.098d -- da co ban dung o CHPNK2606015
--   - "Hd tach HWB D8E7C8B2FD4CB7F5" 309.015d -- phat hien them sau khi xoa 3
--     dong tren, cung trung voi CHPNK2606015 (xoa thu cong tai DB, da cong
--     vao danh sach nay)
-- (ca 4 deu bi trung do nhap nham nam 25 thay vi 26 luc import lich su).

delete from phat_sinh_chi_phi where id in (
  '3fcd9a4e-d8f5-48cb-93ec-9f19b0c548c6',
  '886a0159-d8c0-45aa-a2bd-37e1ba3d22e4',
  '8f11b167-b3fc-4d25-8f23-4e923c0c9e7d',
  '41a4a930-61a5-48ff-9fbf-52df81da67dc'
);

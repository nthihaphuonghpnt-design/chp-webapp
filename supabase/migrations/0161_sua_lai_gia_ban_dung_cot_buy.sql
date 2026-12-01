-- (01/12/2026, da nguoi dung xac nhan): da dung SAI cot "sell" cua file
-- A.Thao lam gia_ban_sell suot cac migration 0157-0160. Nguoi dung xac nhan
-- lai: cot "buy" (CHI PHI KHAC) moi la gia_ban_sell dung, cot "sell" (CHI
-- PHI O HCM) khong lien quan, bo qua hoan toan. Sua lai gia_ban_sell = cot
-- buy (= so_tien_da_chi, vi so_tien_da_chi da duoc nhap dung theo cot buy
-- tu truoc) cho toan bo 19 lo da dong tu doi chieu A.Thao.

alter table phat_sinh_chi_phi disable trigger before_psc_update;

update phat_sinh_chi_phi p
set gia_ban_sell = p.so_tien_da_chi
from don_hang d
where p.don_hang_id = d.id
  and d.so_don_hang in (
    'CHPNK2602001','CHPNK2602002','CHPNK2603001',
    'CHPNK2509004','CHPNK2509005','CHPNK2510001','CHPNK2510002','CHPNK2510003',
    'CHPNK2512004','CHPNK2512005','CHPNK2512006','CHPNK2602005','CHPNK2606005',
    'CHPNK2608004','CHPNK2608005','CHPNK2608008','CHPNK2610001','CHPNK2610002','CHPNK2610003'
  )
  and p.gia_ban_sell is not null
  and p.gia_ban_sell <> p.so_tien_da_chi;

alter table phat_sinh_chi_phi enable trigger before_psc_update;

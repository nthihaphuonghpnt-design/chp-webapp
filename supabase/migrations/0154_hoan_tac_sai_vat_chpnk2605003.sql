-- (01/12/2026): hoan tac migration 0153 -- vat_percent cua phat_sinh_chi_phi
-- la VAT tren GIA VON (so_tien_da_chi), khong phai VAT ban ra. Dat vat_percent
-- =8 lam sai tien_thue/tong_tien (tinh tren 300.000d chi phi, ra 24.000d,
-- khong lien quan gia ban). Tra lai dung: gia_ban_sell = 3.780.000 (da gom
-- VAT ban ra theo quy uoc chung voi dong "Cuoc xe" trong cung lo), vat_percent
-- = null nhu truoc.

alter table phat_sinh_chi_phi disable trigger before_psc_update;

update phat_sinh_chi_phi
set gia_ban_sell = 3780000, vat_percent = null
where id = 'c80ac949-527b-488b-8dad-edd41512dc07';

alter table phat_sinh_chi_phi enable trigger before_psc_update;

-- (01/12/2026, theo yeu cau nguoi dung): bo sung tinh nang "cong ty tra
-- them cho nhan vien khi hien truong chi vuot tam ung" -- truoc gio "Giai
-- chi" voi doi tuong Nhan vien/Tai xe CHI co 1 chieu (nhan vien hoan lai
-- tien tam ung du cho cong ty, tien VAO so quy). Them co "bu_chi_vuot" de
-- phan biet chieu nguoc lai (cong ty tra THEM cho nhan vien, tien RA so
-- quy) khi doi tuong la Nhan vien/Tai xe.

alter table tam_ung_giai_chi add column bu_chi_vuot boolean not null default false;

comment on column tam_ung_giai_chi.bu_chi_vuot is
  'Chi dung khi loai=Giai chi va doi_tuong=Nhan vien/Tai xe. false (mac dinh) = nhan vien hoan lai tam ung du (tien vao quy, nhu truoc gio). true = cong ty tra them cho nhan vien vi hien truong chi vuot tam ung (tien ra quy).';

create or replace function sync_so_quy_tam_ung()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_loai_gd text;
begin
  if TG_OP = 'DELETE' then
    delete from so_quy where nguon_bang = 'tam_ung_giai_chi' and nguon_id = old.id;
    return old;
  end if;
  delete from so_quy where nguon_bang = 'tam_ung_giai_chi' and nguon_id = new.id;
  if new.trang_thai = 'Đã duyệt' and coalesce(new.so_tien, 0) > 0 and new.phuong_thuc in ('Tiền mặt', 'Tài khoản công ty') then
    v_loai_gd := case
      when new.doi_tuong = 'Khách hàng' and new.loai = 'Tạm ứng' then 'Thu'
      when new.doi_tuong = 'Khách hàng' then 'Chi'
      when new.loai = 'Tạm ứng' then 'Chi'
      when new.loai = 'Giải chi' and coalesce(new.bu_chi_vuot, false) then 'Chi'
      else 'Thu' end;
    insert into so_quy (loai_so, loai_giao_dich, so_tien, ngay, noi_dung, nguon_bang, nguon_id)
    values (new.phuong_thuc, v_loai_gd, new.so_tien, new.ngay_thuc_hien, new.loai || ' - ' || coalesce(new.so_phieu, ''), 'tam_ung_giai_chi', new.id);
  end if;
  return new;
end; $function$;

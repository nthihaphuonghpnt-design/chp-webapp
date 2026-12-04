alter table public.don_hang add column if not exists thong_tin_tau text;

-- Create the order and its containers in the same transaction. Caller RLS applies.
create or replace function public.tao_don_hang_excel(p_record jsonb, p_containers text[])
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  input public.don_hang;
  new_id uuid;
  new_code text;
begin
  input := jsonb_populate_record(null::public.don_hang, p_record);
  insert into public.don_hang (
    so_don_hang, khach_hang_id, sale_phu_trach_id, hien_truong_phu_trach_id, chung_tu_phu_trach_id,
    loai_don_hang, loai_kich_co, dvt, so_luong, so_kien, so_kg, so_bl_bk, thong_tin_tau, hang_hoa_id,
    kich_thuoc, noi_lay_cont_hang_id, noi_dong_giao_id, noi_ha_tra_rong_id, ngay_len_don,
    ngay_van_chuyen, han_lenh_ngay, han_lenh_gio, ghi_chu_van_chuyen, gia, nguoi_tao_id
  ) values (
    input.so_don_hang, input.khach_hang_id, input.sale_phu_trach_id, input.hien_truong_phu_trach_id,
    input.chung_tu_phu_trach_id, input.loai_don_hang, input.loai_kich_co, input.dvt, input.so_luong,
    input.so_kien, input.so_kg, input.so_bl_bk, input.thong_tin_tau, input.hang_hoa_id, input.kich_thuoc,
    input.noi_lay_cont_hang_id, input.noi_dong_giao_id, input.noi_ha_tra_rong_id, input.ngay_len_don,
    input.ngay_van_chuyen, input.han_lenh_ngay, input.han_lenh_gio, input.ghi_chu_van_chuyen, input.gia,
    (select id from public.nhan_vien where auth_user_id = auth.uid() and dang_lam_viec limit 1)
  ) returning id, so_don_hang into new_id, new_code;

  insert into public.don_hang_container (don_hang_id, so_cont)
    select new_id, btrim(cont) from unnest(p_containers) as cont
    where nullif(btrim(cont), '') is not null group by btrim(cont);
  return new_code;
end;
$$;

revoke all on function public.tao_don_hang_excel(jsonb, text[]) from public;
grant execute on function public.tao_don_hang_excel(jsonb, text[]) to authenticated;

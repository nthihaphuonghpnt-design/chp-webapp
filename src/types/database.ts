export type PhongBanTen =
  | "Sale"
  | "Hiện trường"
  | "Điều phối"
  | "Chứng từ"
  | "Kế toán"
  | "Giám đốc";

export interface PhongBan {
  id: string;
  ten: string;
  ghi_chu: string | null;
  created_at: string;
}

export interface NhanVien {
  id: string;
  ho_ten: string;
  phong_ban_id: string;
  email_tai_khoan: string | null;
  so_dien_thoai: string | null;
  auth_user_id: string | null;
  dang_lam_viec: boolean;
  luong_co_dinh: number | null;
  muc_dong_bhxh: number | null;
  created_at: string;
  updated_at: string;
}

export interface NhomKhachHang {
  id: string;
  ten: string;
  ghi_chu: string | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export interface KhachHang {
  id: string;
  ten_day_du: string;
  ten_viet_tat: string | null;
  dia_chi: string | null;
  ma_so_thue: string | null;
  nguoi_lien_he: string | null;
  dien_thoai: string | null;
  email: string | null;
  ghi_chu: string | null;
  nhom_khach_hang_id: string | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export interface NhaCungCap {
  id: string;
  ten: string;
  ma_so_thue: string | null;
  dia_chi: string | null;
  nguoi_lien_he: string | null;
  dien_thoai: string | null;
  email: string | null;
  ghi_chu: string | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export type NhomDoiTacThueNgoai =
  | "Công ty đối tác (vận tải)"
  | "Hãng tàu"
  | "Đại lý cước biển"
  | "Dịch vụ khác";

export interface DoiTacThueNgoai {
  id: string;
  ten: string;
  ma_so_thue: string | null;
  nhom: NhomDoiTacThueNgoai;
  dia_chi: string | null;
  nguoi_lien_he: string | null;
  dien_thoai: string | null;
  email: string | null;
  ghi_chu: string | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoaiChiPhi {
  id: string;
  ten: string;
  nhom_chi_phi: string | null;
  ghi_chu: string | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoaiContainer {
  id: string;
  ten: string;
  ghi_chu: string | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export interface HangHoa {
  id: string;
  ten: string;
  ghi_chu: string | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export type LoaiDiaDiem = "Cảng" | "Kho" | "Depot" | "Nơi giao nhận" | "Khác";

export interface DiaDiem {
  id: string;
  ma_dia_diem: string | null;
  ten: string;
  loai: LoaiDiaDiem | null;
  dia_chi: string | null;
  khu_vuc: string | null;
  ghi_chu: string | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export interface XeVanChuyen {
  id: string;
  so_xe: string;
  loai_xe: string | null;
  doi_tac_thue_ngoai_id: string | null;
  ghi_chu: string | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export type LoaiDonHang = "Xuất" | "Nhập" | "Khác";
export type LoaiKichCo = "20'" | "40'" | "45'" | "Hàng lẻ";
export type Dvt = "Cont" | "Chuyến" | "Kiện" | "Khối" | "Tấn" | "Kg" | "2x20";
export type TrangThaiDonHang = "Tiếp nhận" | "Làm thủ tục" | "Thông quan" | "Giao hàng" | "Hoàn tất";

export interface DonHang {
  id: string;
  so_don_hang: string;
  khach_hang_id: string | null;
  loai_don_hang: LoaiDonHang | null;
  loai_kich_co: LoaiKichCo | null;
  loai_cont_hang_id: string | null;
  dvt: Dvt | null;
  so_luong: number | null;
  so_kien: number | null;
  so_kg: number | null;
  so_bl_bk: string | null;
  thong_tin_tau?: string | null;
  so_lo: string | null;
  hang_hoa_id: string | null;
  kich_thuoc: string | null;
  noi_lay_cont_hang_id: string | null;
  noi_dong_giao_id: string | null;
  noi_ha_tra_rong_id: string | null;
  ngay_len_don: string;
  ngay_van_chuyen: string | null;
  han_lenh_ngay: string | null;
  han_lenh_gio: string | null;
  thoi_gian_tra_rong: string | null;
  ghi_chu_van_chuyen: string | null;
  gia: number | null;
  trang_thai: TrangThaiDonHang;
  ops_xac_nhan: boolean;
  cs_xac_nhan: boolean;
  nguoi_tao_id: string | null;
  sale_phu_trach_id: string | null;
  hien_truong_phu_trach_id: string | null;
  chung_tu_phu_trach_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DonHangContainer {
  id: string;
  don_hang_id: string;
  so_cont: string | null;
  so_seal: string | null;
  loai_cont_hang_id: string | null;
  khoi_luong: number | null;
  ghi_chu: string | null;
  created_at: string;
  updated_at: string;
}

export type LoaiHinhXnk =
  | "Nhập kinh doanh"
  | "Nhập ủy thác"
  | "Xuất kinh doanh"
  | "Xuất ủy thác"
  | "Tạm nhập tái xuất"
  | "Khác";
export type LuongToKhai = "Xanh" | "Vàng" | "Đỏ";
export type TrangThaiToKhai = "Đang mở tờ khai" | "Chờ kiểm hóa" | "Đã thông quan" | "Giải phóng hàng";

export interface ToKhaiHaiQuan {
  id: string;
  don_hang_id: string;
  so_to_khai: string | null;
  ngay_mo_to_khai: string | null;
  loai_hinh_xnk: LoaiHinhXnk | null;
  chi_cuc_hai_quan: string | null;
  luong_to_khai: LuongToKhai | null;
  thue_nhap_khau: number | null;
  thue_vat_nk: number | null;
  thue_khac: number | null;
  ngay_thong_quan: string | null;
  trang_thai: TrangThaiToKhai;
  ai_dong_thue: "Khách hàng tự đóng" | "CHP đóng hộ";
  created_at: string;
  updated_at: string;
}

export type DieuDongXe = "Công ty (tự thực hiện)" | "Thuê ngoài";
export type TrangThaiVanChuyen = "Đã duyệt lệnh" | "Đã xuất phát" | "Đã điều động" | "Đã xác nhận" | "Đã hoàn thành";

export interface ChiTietVanChuyen {
  id: string;
  don_hang_id: string;
  ngay_vc: string | null;
  dieu_dong_xe: DieuDongXe | null;
  so_xe: string | null;
  tai_xe_cty_thue: string | null;
  diem_1_id: string | null;
  diem_2_id: string | null;
  diem_3_id: string | null;
  trang_thai: TrangThaiVanChuyen;
  created_at: string;
  updated_at: string;
}

export type LienKetToi =
  | "Tiếp nhận"
  | "Làm thủ tục"
  | "Thông quan"
  | "Giao hàng"
  | "Hoàn tất"
  | "Chi phí phát sinh"
  | "Chi tiết vận chuyển"
  | "Thuê ngoài"
  | "Hợp đồng"
  | "Hóa đơn"
  | "Hợp đồng nhân viên";

export type LoaiDinhKem =
  | "Ảnh hàng hóa tại cảng"
  | "Ảnh container/seal"
  | "Chứng từ thông quan"
  | "Hóa đơn/chứng từ chi phí"
  | "Khác";

export interface DinhKem {
  id: string;
  don_hang_id: string | null;
  hop_dong_id: string | null;
  hoa_don_id: string | null;
  to_khai_id: string | null;
  hop_dong_nhan_vien_id: string | null;
  lien_ket_toi: LienKetToi | null;
  loai_dinh_kem: LoaiDinhKem | null;
  duong_dan_file: string;
  ten_file: string | null;
  nguoi_upload_id: string | null;
  thoi_gian_upload: string;
  ghi_chu: string | null;
}

export type TrangThaiChiPhi = "Nháp" | "Chờ duyệt" | "Đã duyệt" | "Từ chối";

// Nguon tien thanh toan cho 1 khoan chi phi/thue ngoai — Hien truong/Chung tu
// duoc he thong TU DONG gan "Tạm ứng nhân viên" (khong tu chon), Dieu
// phoi/Ke toan chon tay. Xem migration 0062.
export type NguonThanhToan = "Tiền mặt" | "Tài khoản công ty" | "Tạm ứng nhân viên";

export interface PhatSinhChiPhi {
  id: string;
  don_hang_id: string;
  loai_chi_phi_id: string | null;
  nha_cung_cap_id: string | null;
  doi_tac_thue_ngoai_id: string | null;
  chi_tiet_van_chuyen_id: string | null;
  to_khai_id: string | null;
  nguon_tu_dong: string | null;
  phuong_thuc_thanh_toan: "Tiền mặt" | "Tài khoản công ty" | null;
  nguon_thanh_toan: NguonThanhToan | null;
  tam_ung_id: string | null;
  phieu_quyet_toan_id: string | null;
  so_luong: number | null;
  don_gia: number | null;
  so_tien_da_chi: number | null;
  gia_ban_sell: number | null;
  vat_percent: number | null;
  tien_thue: number;
  tong_tien: number;
  noi_bo: boolean;
  chi_ho: boolean;
  tt_thue: boolean;
  ngay_phat_sinh: string;
  nguoi_nhap_id: string | null;
  nguoi_duyet_id: string | null;
  hoa_don_id: string | null;
  trang_thai: TrangThaiChiPhi;
  tinh_trang_thanh_toan: TinhTrangThanhToan;
  so_tien_da_thanh_toan: number | null;
  ghi_chu: string | null;
  /** So hoa don/chung tu GOC cua nha cung cap/ben thu 3 — chi co y nghia khi
   * chi_ho=true. Khac hoa_don_id (hoa don CHP tu xuat cho KHACH). */
  so_chung_tu_goc: string | null;
  created_at: string;
  updated_at: string;
}

export interface PhuThu {
  id: string;
  don_hang_id: string;
  loai_phu_thu: string | null;
  thanh_tien: number | null;
  hoa_don_id: string | null;
  ghi_chu: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChiPhiGiaoNhan {
  id: string;
  don_hang_id: string;
  loai: string | null;
  nhan_vien_id: string | null;
  thanh_tien: number | null;
  ghi_chu: string | null;
  created_at: string;
  updated_at: string;
}

export type LoaiDichVuThue = "Vận tải nội địa thuê ngoài" | "Cước đường biển" | "Dịch vụ bên thứ 3 khác";
export type TinhTrangThanhToan = "Chưa thanh toán" | "Một phần" | "Đã đủ";
export type TrangThaiThueNgoai = "Chờ duyệt" | "Đã duyệt" | "Từ chối";

export interface DonThueNgoai {
  id: string;
  don_hang_id: string;
  loai_dich_vu_thue: LoaiDichVuThue | null;
  doi_tac_thue_ngoai_id: string | null;
  chi_tiet_van_chuyen_id: string | null;
  noi_dung: string | null;
  so_luong: number | null;
  don_gia: number | null;
  so_tien_da_chi: number | null;
  gia_ban_sell: number | null;
  chi_ho: boolean;
  tinh_trang_thanh_toan: TinhTrangThanhToan;
  so_tien_da_thanh_toan: number | null;
  phuong_thuc_thanh_toan: "Tiền mặt" | "Tài khoản công ty" | null;
  nguon_thanh_toan: NguonThanhToan | null;
  tam_ung_id: string | null;
  phieu_quyet_toan_id: string | null;
  hoa_don_id: string | null;
  ngay_thue: string;
  trang_thai: TrangThaiThueNgoai;
  nguoi_nhap_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface BangGiaKhachHang {
  id: string;
  khach_hang_id: string;
  loai_chi_phi_id: string;
  hang_hoa_id: string | null;
  don_gia: number | null;
  don_vi: string | null;
  ghi_chu: string | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export interface DinhPhiThang {
  id: string;
  thang_nam: string;
  khoan_muc: string;
  so_tien: number | null;
  dang_hoat_dong: boolean;
  created_at: string;
  updated_at: string;
}

export type TrangThaiNhacNho = "Chưa thực hiện" | "Đã thực hiện";

export interface LichNhacNho {
  id: string;
  phong_ban_id: string;
  don_hang_id: string | null;
  noi_dung: string;
  nguoi_phu_trach_id: string | null;
  nguoi_tao_id: string | null;
  ngay_du_kien: string;
  trang_thai: TrangThaiNhacNho;
  created_at: string;
  updated_at: string;
}

export type LoaiTamUng = "Tạm ứng" | "Giải chi";
export type DoiTuongTamUng = "Nhân viên" | "Tài xế" | "Khách hàng";
export type TrangThaiTamUng = "Đề nghị" | "Đã duyệt" | "Từ chối";

export interface TamUngGiaiChi {
  id: string;
  loai: LoaiTamUng;
  ngay_thuc_hien: string;
  doi_tuong: DoiTuongTamUng;
  nhan_vien_id: string | null;
  ten_tai_xe: string | null;
  khach_hang_id: string | null;
  lan: number | null;
  so_tien: number;
  muc_tam_ung_toi_da: number | null;
  so_phieu: string | null;
  ghi_chu: string | null;
  trang_thai: TrangThaiTamUng;
  phuong_thuc: "Tiền mặt" | "Tài khoản công ty" | null;
  nguoi_de_nghi_id: string | null;
  don_hang_id: string | null;
  phieu_quyet_toan_id: string | null;
  created_at: string;
  updated_at: string;
}

// "Kế toán đã tiếp nhận" (khong phai "Đã hoàn thành") moi la dieu kien du de
// khoa nhap/sua chi phi va dua vao Phieu quyet toan — xem migration 0064.
export type TrangThaiCongViec = "Chưa hoàn thành" | "Đã hoàn thành" | "Đã tiếp nhận";

export interface CongViecHoanThanh {
  id: string;
  don_hang_id: string;
  nhan_vien_id: string;
  trang_thai: TrangThaiCongViec;
  hoan_thanh_luc: string | null;
  hoan_thanh_boi: string | null;
  tiep_nhan_luc: string | null;
  tiep_nhan_boi: string | null;
  created_at: string;
  updated_at: string;
}

export type TrangThaiPhieuQuyetToan = "Nháp" | "Đã duyệt" | "Đã thanh toán" | "Đã hủy";

export interface PhieuQuyetToanTamUng {
  id: string;
  so_phieu: string | null;
  nhan_vien_id: string;
  ngay_quyet_toan: string;
  tong_da_tam_ung: number;
  tong_chi_thuc_te: number;
  chenh_lech_rong: number;
  trang_thai: TrangThaiPhieuQuyetToan;
  phuong_thuc: "Tiền mặt" | "Tài khoản công ty" | null;
  nguoi_duyet_id: string | null;
  ghi_chu: string | null;
  created_at: string;
  updated_at: string;
}

export interface PhieuQuyetToanChiTiet {
  id: string;
  phieu_id: string;
  don_hang_id: string;
  created_at: string;
}

// Ket qua tra ve tu RPC don_hang_cho_quyet_toan(p_nhan_vien_id) — danh sach
// don hang du dieu kien lap phieu quyet toan cho 1 nhan vien.
export interface DonHangChoQuyetToan {
  don_hang_id: string;
  so_don_hang: string;
  tong_tam_ung: number;
  tong_chi_treo: number;
}

export type LoaiHopDong = "Dịch vụ logistics" | "Ủy thác XNK" | "Khác";

export type TrangThaiHopDong = "Chưa có hợp đồng" | "Đã có hợp đồng";

export interface HopDongKhachHang {
  id: string;
  khach_hang_id: string | null;
  nha_cung_cap_id: string | null;
  so_hop_dong: string | null;
  loai_hop_dong: LoaiHopDong | null;
  ngay_hieu_luc: string | null;
  ngay_het_han: string | null;
  trang_thai_hop_dong: TrangThaiHopDong;
  ghi_chu: string | null;
  nguoi_tao_id: string | null;
  created_at: string;
  updated_at: string;
}

export type LoaiHopDongNhanVien = "Thử việc" | "Xác định thời hạn" | "Không xác định thời hạn" | "Khác";

export interface HopDongNhanVien {
  id: string;
  nhan_vien_id: string;
  so_hop_dong: string | null;
  loai_hop_dong: LoaiHopDongNhanVien | null;
  chuc_vu: string | null;
  ngay_hieu_luc: string | null;
  ngay_het_han: string | null;
  luong_theo_hop_dong: number | null;
  trang_thai_hop_dong: TrangThaiHopDong;
  ghi_chu: string | null;
  nguoi_tao_id: string | null;
  created_at: string;
  updated_at: string;
}

export type TrangThaiThuTien = "Chưa thu" | "Thu một phần" | "Đã thu đủ";

export interface HoaDonXuat {
  id: string;
  khach_hang_id: string;
  so_hoa_don: string | null;
  ngay_xuat: string;
  tong_tien_truoc_thue: number | null;
  vat_percent: number | null;
  tien_vat: number;
  tien_chi_ho: number | null;
  tong_tien: number;
  trang_thai_thanh_toan: TrangThaiThuTien;
  so_tien_da_thu: number | null;
  phuong_thuc_thu: "Tiền mặt" | "Tài khoản công ty" | null;
  ghi_chu: string | null;
  nguoi_tao_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SoQuy {
  id: string;
  loai_so: "Tiền mặt" | "Tài khoản công ty";
  loai_giao_dich: "Thu" | "Chi";
  so_tien: number;
  ngay: string;
  noi_dung: string | null;
  nguon_bang: string;
  nguon_id: string;
  created_at: string;
  updated_at: string;
}

export interface LuongDaTra {
  id: string;
  nhan_vien_id: string;
  thang_luong: string;
  so_tien: number;
  phuong_thuc: "Tiền mặt" | "Tài khoản công ty";
  ngay_tra: string;
  ghi_chu: string | null;
  nguoi_tra_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface HoaDonDonHang {
  id: string;
  hoa_don_id: string;
  don_hang_id: string;
}

// Minimal Database type so the Supabase client stays type-safe without
// requiring the full generated schema (can be replaced by `supabase gen types` later).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Database = any;

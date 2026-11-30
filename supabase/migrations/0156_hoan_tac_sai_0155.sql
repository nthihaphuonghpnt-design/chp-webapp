-- (01/12/2026): hoan tac toan bo migration 0155 -- gia dinh debit note la
-- chi ho ngang gia (buy=sell) la SAI. File "DUNG/A Thao/Duyet file
-- A.Thao.xlsx" (sheet ATHNK26.02.002 / ATHNK26.03.001) moi la nguon dung,
-- cho thay nhieu khoan co loi thuc (vd Kiem dich lay mau: von 700k ban
-- 1.7tr), va so tien khac debit note o vai dong. Xoa 8 dong da them sai de
-- lam lai dung theo file A.Thao.

delete from phat_sinh_chi_phi where ghi_chu like '%[theo debit note 107991419910]' or ghi_chu like '%[theo debit note 108007807460]';

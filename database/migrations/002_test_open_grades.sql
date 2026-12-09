-- Testni bir nechta sinf o'quvchilariga ochish. NULL — faqat testning o'z sinfi (tests.grade).
-- Qiymat vergul bilan ajratilgan sinflar: masalan '1,2,3,4'. O'z sinfi doim ro'yxatda bo'ladi.
ALTER TABLE tests ADD COLUMN open_grades TEXT;

/*
  Dữ liệu CTG — chỉ ghi số đã được công bố. Đơn vị tiền: tỷ đồng (trừ giá cổ phiếu: đồng).
  Mỗi số có: v (giá trị), nguon (mã nguồn bên dưới), ghiChu (tùy chọn),
  kieu: 'cong-bo' (mặc định) | 'tinh' (tính từ số công bố) | 'ben-thu-ba' (trang tổng hợp tự tính).
  Số chưa tìm được thì để null — trang sẽ hiện "chưa có dữ liệu".
  Muốn cập nhật: sửa số ở đây, ghi nguồn, rồi commit.
*/
window.CO_PHIEU = window.CO_PHIEU || {};
window.CO_PHIEU.CTG = {
  ma: 'CTG',
  ten: 'Ngân hàng TMCP Công Thương Việt Nam (VietinBank)',
  san: 'HOSE',
  loai: 'ngan-hang',
  capNhat: '22/12/2026',

  nguon: {
    S1: { ten: 'BBW: VietinBank trích lập gần 7.800 tỷ dự phòng quý III, lợi nhuận vẫn tăng 29% (theo BCTC hợp nhất Q3/2026)', ngay: '03/11/2026', url: 'https://bbw.vn/vietinbank-trich-lap-gan-7800-ti-dong-du-phong-quy-iii-loi-nhuan-van-tang-29-61285.html' },
    S2: { ten: 'Mekong ASEAN: VietinBank 2026, bài toán hiệu suất của cỗ máy 3 triệu tỷ đồng (theo BCTC Q3/2026)', ngay: '14/11/2026', url: 'https://mekongasean.vn/vietinbank-2026-bai-toan-hieu-suat-cua-co-may-3-trieu-ty-dong-61220.html' },
    S3: { ten: 'Tuổi Trẻ: VietinBank năm 2025, cải thiện hiệu quả, tăng trưởng mạnh mẽ', ngay: '01/03/2026', url: 'https://tuoitre.vn/vietinbank-nam-2025-cai-thien-hieu-qua-tang-truong-manh-me-20260228205652376.htm' },
    S4: { ten: 'Người Quan Sát: Soi danh mục cho vay của VietinBank năm 2025', ngay: '04/02/2026', url: 'https://nguoiquansat.vn/soi-danh-muc-cho-vay-cua-vietinbank-nam-2025-272602.html' },
    S5: { ten: 'Doanh nhân (Báo Pháp luật): Lợi nhuận quý IV/2024 của VietinBank tăng mạnh 60%', ngay: '28/01/2025', url: 'https://doanhnhan.baophapluat.vn/loi-nhuan-quy-iv2024-cua-vietinbank-ctg-tang-manh-60-80405.html' },
    S6: { ten: 'Người Quan Sát: VietinBank có hơn 13.800 tỷ đồng nợ có khả năng mất vốn', ngay: '28/01/2025', url: 'https://nguoiquansat.vn/vietinbank-ctg-co-hon-13-800-ty-dong-no-xau-kha-nang-mat-von-195074.html' },
    S7: { ten: 'Đại biểu Nhân dân: VietinBank năm 2024, chạy đà hiệu quả, bứt phá thành công', ngay: '24/02/2025', url: 'https://daibieunhandan.vn/vietinbank-nam-2024-chay-da-hieu-qua-but-pha-thanh-cong-10360227.html' },
    S8: { ten: 'StockAnalysis: lịch sử giá và thông tin CTG (HOSE)', ngay: '16/12/2026', url: 'https://stockanalysis.com/quote/hose/CTG/history/' },
    S9: { ten: 'Báo Đầu tư: VietinBank quý I/2026 tiếp tục nền tảng tăng trưởng bền vững', ngay: '22/05/2026', url: 'https://baodautu.vn/vietinbank-quy-i2026-tiep-tuc-nen-tang-tang-truong-ben-vung-d602384.html' },
    S10: { ten:'Bảng "Chỉ tiêu tài chính (Q3 - 2026)" do bạn chụp gửi (ảnh không ghi tên trang nguồn). EPS và P/E trong bảng khớp với StockAnalysis', ngay: '16/12/2026', url: null },
    S11: { ten: 'BCTC riêng lẻ quý III/2026 của VietinBank (bản có chữ ký số, công bố 30/10/2026 tại investor.vietinbank.vn). Bạn tải về và mình đọc trực tiếp', ngay: '30/10/2026', url: null }
  },

  thiTruong: {
    gia: { v: 29800, nguon: 'S8', ghiChu: 'Giá đóng cửa phiên 16/12/2026 (đồng/cổ phiếu)' },
    soCP: { v: 7767000000, nguon: 'S2', kieu: 'tinh', ghiChu: 'Vốn điều lệ cuối 2025 là 77.670 tỷ đồng, chia cho mệnh giá 10.000 đ. StockAnalysis cũng ghi 7,77 tỷ cổ phiếu.' },
    peThamKhao: { v: 5.44, nguon: 'S8', kieu: 'ben-thu-ba', ghiChu: 'P/E 4 quý gần nhất do StockAnalysis tự tính, chưa đối chiếu với BCTC' },
    epsThamKhao: { v: 5479.48, nguon: 'S8', kieu: 'ben-thu-ba', ghiChu: 'EPS 4 quý gần nhất do StockAnalysis tự tính' },
    vcsh: { v: 199498, nguon: 'S11', ghiChu: 'Vốn chủ sở hữu RIÊNG LẺ tại 30/09/2026. Số hợp nhất (tính cả công ty con) sẽ cao hơn một chút.' },
    pbThamKhao: { v: 1.12, nguon: 'S10', kieu: 'ben-thu-ba', ghiChu: 'P/B quý 3/2026 trong bảng chỉ tiêu tài chính bạn gửi' }
  },

  // Số đọc trực tiếp từ BCTC gốc (tỷ đồng, làm tròn từ triệu đồng). [kỳ này, kỳ so sánh]
  bctc: {
    ten: 'BCTC riêng lẻ quý III/2026',
    nguon: 'S11',
    canDoi: {
      cot: ['30/09/2026', '31/12/2025 (đã kiểm toán)'],
      so: {
        vcsh: [199498, 172387],
        tongTS: [2917916, 2735389],
        choVay: [2123573, 1975769],
        tienGui: [1939515, 1790692],
        khongKyHan: [438969, 444566],
        nhom1: [2074916, 1936725],
        nhom2: [22995, 17244],
        nhom3: [7510, 1468],
        nhom4: [2909, 572],
        nhom5: [15243, 19760],
        duPhongSoDu: [41169, 34603],
        noDaXuLy: [203286, 185074]
      }
    },
    ketQua: {
      cot: ['9 tháng 2026', '9 tháng 2025'],
      so: {
        nii: [60845, 47508],
        opex: [18258, 16170],
        ppop: [59029, 44466],
        duPhongCP: [20708, 16938],
        lntt: [38321, 27528],
        lnst: [30623, 22033],
        xuLyDuPhong: [14142, 15176]
      }
    }
  },

  // Thứ tự: cũ -> mới. "loai": 'nam' (cả năm) hoặc 'luy-ke' (lũy kế trong năm).
  ky: [
    {
      id: '2024', ten: 'Năm 2024', loai: 'nam', ngayChot: '31/12/2024',
      so: {
        nii: { v: 62400, nguon: 'S5', ghiChu: 'Làm tròn 62,4 nghìn tỷ (bài báo in nhầm đơn vị là "tỷ")' },
        toi: { v: 81900, nguon: 'S7', ghiChu: 'Làm tròn 81,9 nghìn tỷ' },
        opex: null,
        ppop: { v: 54900, nguon: 'S7', ghiChu: 'Làm tròn 54,9 nghìn tỷ' },
        duPhongCP: null,
        lntt: { v: 31758, nguon: 'S6', ghiChu: 'Hợp nhất' },
        lnst: { v: 25475, nguon: 'S6' },
        lnstMe: null,
        tongTS: { v: 2385000, nguon: 'S7', ghiChu: '"Gần 2.385 nghìn tỷ"' },
        choVay: { v: 1726000, nguon: 'S7', ghiChu: 'Dư nợ tín dụng hợp nhất' },
        tienGui: { v: 1606000, nguon: 'S7' },
        vcsh: null,
        noXau: { v: 21473, nguon: 'S5', ghiChu: 'Nợ nhóm 3–5' },
        duPhongSoDu: null,
        tyLeNoXau: { v: 1.25, nguon: 'S6' },
        baoPhu: { v: 170.7, nguon: 'S7' },
        casa: { v: 400000, nguon: 'S7', ghiChu: '"Gần 400 nghìn tỷ"' },
        tyLeCasa: { v: 24.8, nguon: 'S7' },
        nim: { v: 2.92, nguon: 'S7' },
        roe: { v: 18.47, nguon: 'S7' },
        roa: { v: 1.44, nguon: 'S7' },
        cir: { v: 27.5, nguon: 'S7' },
        tangNii: { v: 17.8, nguon: 'S5', ghiChu: 'Bài viết làm tròn là 18%' },
        tangPpop: { v: 18.5, nguon: 'S7' },
        tangDuPhong: null,
        tangLntt: { v: 27.1, nguon: 'S6' },
        tangChoVay: { v: 16.8, nguon: 'S7', ghiChu: 'So với cuối 2023' }
      }
    },
    {
      id: '2025', ten: 'Năm 2025', loai: 'nam', ngayChot: '31/12/2025',
      so: {
        nii: { v: 66453, nguon: 'S4' },
        toi: { v: 87295, nguon: 'S4' },
        opex: { v: 26551, nguon: 'S4' },
        ppop: { v: 60700, nguon: 'S3', ghiChu: 'Làm tròn 60,7 nghìn tỷ' },
        duPhongCP: { v: 17298, nguon: 'S4', ghiChu: 'Tuổi Trẻ làm tròn là 17,3 nghìn tỷ' },
        lntt: { v: 43446, nguon: 'S4' },
        lnst: null,
        lnstMe: null,
        tongTS: { v: 2768000, nguon: 'S3' },
        choVay: { v: 1992000, nguon: 'S3' },
        tienGui: { v: 1794000, nguon: 'S3' },
        vcsh: null,
        noXau: null,
        duPhongSoDu: null,
        tyLeNoXau: { v: 1.1, nguon: 'S3' },
        baoPhu: { v: 158.8, nguon: 'S3' },
        casa: { v: 458100, nguon: 'S3' },
        tyLeCasa: { v: 25.5, nguon: 'S3' },
        nim: { v: 2.59, nguon: 'S3', ghiChu: 'Báo Đầu tư cũng ghi 2,59%; Người Quan Sát ghi 2,62%' },
        roe: { v: 21.25, nguon: 'S3' },
        roa: { v: 1.69, nguon: 'S3' },
        cir: { v: 30.4, nguon: 'S4' },
        tangNii: { v: 6.5, nguon: 'S4' },
        tangPpop: { v: 2.3, nguon: 'S3' },
        tangDuPhong: { v: -37.3, nguon: 'S3' },
        tangLntt: { v: 36.8, nguon: 'S3' },
        tangChoVay: { v: 15.7, nguon: 'S3', ghiChu: 'So với cuối 2024' }
      }
    },
    {
      id: '9T2026', ten: '9 tháng 2026', loai: 'luy-ke', ngayChot: '30/09/2026',
      so: {
        nii: { v: 61931, nguon: 'S2' },
        toi: null,
        opex: null,
        ppop: null,
        duPhongCP: { v: 20781, nguon: 'S1' },
        lntt: { v: 39557, nguon: 'S1' },
        lnst: null,
        lnstMe: { v: 31492, nguon: 'S1' },
        tongTS: { v: 2952000, nguon: 'S2', ghiChu: '"2,952 triệu tỷ"' },
        choVay: { v: 2141458, nguon: 'S1' },
        tienGui: { v: 1944000, nguon: 'S2' },
        vcsh: null,
        noXau: { v: 25781, nguon: 'S2', ghiChu: 'Nhóm 3: 7.523; nhóm 4: 2.957; nhóm 5: 15.301' },
        duPhongSoDu: { v: 41353, nguon: 'S1', ghiChu: 'Số dư dự phòng rủi ro cho vay' },
        tyLeNoXau: { v: 1.2, nguon: 'S2' },
        baoPhu: { v: 160.4, nguon: 'S2' },
        casa: null,
        tyLeCasa: null,
        nim: null,
        roe: null,
        roa: null,
        cir: { v: 24.7, nguon: 'S2' },
        tangNii: { v: 27.7, nguon: 'S2', ghiChu: 'So với 9 tháng 2025' },
        tangPpop: null,
        tangDuPhong: { v: 22.6, nguon: 'S1', ghiChu: 'So với 9 tháng 2025' },
        tangLntt: { v: 33.9, nguon: 'S1', ghiChu: 'So với 9 tháng 2025' },
        tangChoVay: { v: 7.5, nguon: 'S2', ghiChu: 'So với đầu năm (31/12/2025)' }
      }
    }
  ]
};

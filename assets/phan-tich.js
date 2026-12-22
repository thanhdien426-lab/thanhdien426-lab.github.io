/*
  Công cụ phân tích cổ phiếu ngân hàng.
  Dữ liệu nằm ở assets/co-phieu/<ma>.js. File này chỉ đọc dữ liệu, tính chỉ số và vẽ trang.
  Nguyên tắc: không bịa số. Thiếu số -> "chưa có dữ liệu". Số tự tính hoặc giả định đều được gắn nhãn.
*/
(function () {
  'use strict';

  var app = document.getElementById('phan-tich-app');
  if (!app) return;
  var KHO = window.CO_PHIEU || {};

  // ---------- Định nghĩa chỉ số ----------
  // dv: 'ty' (tỷ đồng) | 'pct' (%) | 'tang' (% tăng trưởng)
  var CHI_SO = {
    tongTS: { nhan: 'Tổng tài sản', dv: 'ty', gt: 'Toàn bộ những gì ngân hàng đang nắm giữ: các khoản cho vay, trái phiếu, tiền gửi ở ngân hàng khác… Con số này cho biết quy mô của ngân hàng.' },
    choVay: { nhan: 'Cho vay khách hàng', dv: 'ty', gt: 'Tổng dư nợ mà ngân hàng đang cho khách vay. Đây là "hàng hóa" chính để ngân hàng kiếm lãi.' },
    tangChoVay: { nhan: 'Tăng trưởng cho vay', dv: 'tang', gt: 'Dư nợ tăng bao nhiêu %. Tăng đều là tốt. Tăng quá nhanh thì cần xem chất lượng khoản vay có bị buông lỏng không.' },
    tienGui: { nhan: 'Tiền gửi khách hàng', dv: 'ty', gt: 'Tiền người dân và doanh nghiệp gửi vào ngân hàng. Đây là nguồn vốn chính để ngân hàng cho vay.' },
    ldr: { nhan: 'Cho vay / Tiền gửi', dv: 'pct', gt: 'Cứ 100 đồng tiền gửi thì ngân hàng cho vay ra bao nhiêu. Quá cao nghĩa là ngân hàng phải đi vay thêm nguồn khác, đắt hơn và rủi ro hơn. Đây chỉ là phép chia đơn giản, KHÔNG phải tỷ lệ LDR tính theo công thức của NHNN.' },
    casa: { nhan: 'Tiền gửi không kỳ hạn (CASA)', dv: 'ty', gt: 'Tiền để trong tài khoản thanh toán. Ngân hàng chỉ phải trả lãi gần như bằng 0 cho khoản này, nên đây là nguồn vốn rẻ nhất.' },
    tyLeCasa: { nhan: 'Tỷ lệ CASA', dv: 'pct', gt: 'CASA chiếm bao nhiêu % tổng tiền gửi. Càng cao thì chi phí vốn của ngân hàng càng thấp.' },

    nii: { nhan: 'Thu nhập lãi thuần', dv: 'ty', gt: 'Lãi thu từ cho vay trừ đi lãi phải trả cho người gửi tiền. Đây là nguồn thu lớn nhất của ngân hàng.' },
    tangNii: { nhan: 'Tăng trưởng thu nhập lãi thuần', dv: 'tang', gt: 'Thu nhập lãi thuần tăng bao nhiêu % so với cùng kỳ.' },
    toi: { nhan: 'Tổng thu nhập hoạt động', dv: 'ty', gt: 'Thu nhập lãi thuần cộng thêm thu nhập ngoài lãi (phí dịch vụ, ngoại hối, chứng khoán…).' },
    opex: { nhan: 'Chi phí hoạt động', dv: 'ty', gt: 'Lương nhân viên, thuê chi nhánh, công nghệ… Đây là chi phí để vận hành ngân hàng.' },
    cir: { nhan: 'CIR (chi phí / thu nhập)', dv: 'pct', gt: 'Cứ 100 đồng thu nhập thì tốn bao nhiêu đồng chi phí vận hành. Càng thấp thì ngân hàng vận hành càng hiệu quả.' },
    ppop: { nhan: 'Lợi nhuận trước dự phòng', dv: 'ty', gt: 'Tổng thu nhập hoạt động trừ chi phí hoạt động, trước khi trích tiền phòng nợ xấu. Con số này cho thấy "sức kiếm tiền" thật của ngân hàng.' },
    tangPpop: { nhan: 'Tăng trưởng LN trước dự phòng', dv: 'tang', gt: 'Lợi nhuận trước dự phòng tăng bao nhiêu %. Nếu lợi nhuận trước thuế tăng mạnh mà chỉ số này tăng ít, thì phần tăng chủ yếu đến từ việc trích dự phòng ít đi.' },
    duPhongCP: { nhan: 'Chi phí dự phòng rủi ro', dv: 'ty', gt: 'Tiền ngân hàng trích ra trong kỳ để phòng những khoản vay có thể không đòi được. Trích ít thì lợi nhuận đẹp hơn, nhưng "tấm đệm" an toàn mỏng đi.' },
    tangDuPhong: { nhan: 'Tăng trưởng chi phí dự phòng', dv: 'tang', gt: 'Chi phí dự phòng tăng hay giảm bao nhiêu % so với cùng kỳ.' },
    lntt: { nhan: 'Lợi nhuận trước thuế', dv: 'ty', gt: 'Lợi nhuận trước dự phòng trừ chi phí dự phòng.' },
    tangLntt: { nhan: 'Tăng trưởng LN trước thuế', dv: 'tang', gt: 'Lợi nhuận trước thuế tăng bao nhiêu % so với cùng kỳ.' },
    lnst: { nhan: 'Lợi nhuận sau thuế', dv: 'ty', gt: 'Lợi nhuận còn lại sau khi nộp thuế thu nhập doanh nghiệp.' },
    lnstMe: { nhan: 'LNST của cổ đông ngân hàng mẹ', dv: 'ty', gt: 'Phần lợi nhuận sau thuế thật sự thuộc về người cầm cổ phiếu CTG. Dùng số này để tính EPS và P/E.' },

    nim: { nhan: 'NIM (biên lãi ròng)', dv: 'pct', gt: 'Ngân hàng "ăn chênh lệch" được bao nhiêu % trên tài sản sinh lãi. NIM giảm nghĩa là cho vay rẻ đi hoặc huy động đắt lên.' },
    roe: { nhan: 'ROE', dv: 'pct', gt: 'Cứ 100 đồng vốn của cổ đông thì làm ra bao nhiêu đồng lãi mỗi năm. Đây là thước đo quan trọng nhất về hiệu quả.' },
    roa: { nhan: 'ROA', dv: 'pct', gt: 'Cứ 100 đồng tài sản thì làm ra bao nhiêu đồng lãi. Với ngân hàng, ROA trên 1% thường được coi là tốt.' },

    noXau: { nhan: 'Nợ xấu (nhóm 3–5)', dv: 'ty', gt: 'Các khoản vay quá hạn trên 90 ngày hoặc bị đánh giá khó thu hồi.' },
    tyLeNoXau: { nhan: 'Tỷ lệ nợ xấu', dv: 'pct', gt: 'Nợ xấu chiếm bao nhiêu % tổng cho vay. NHNN yêu cầu giữ dưới 3%.' },
    duPhongSoDu: { nhan: 'Số dư dự phòng cho vay', dv: 'ty', gt: 'Tổng "quỹ phòng thân" ngân hàng đã tích lũy để bù cho nợ không đòi được.' },
    baoPhu: { nhan: 'Tỷ lệ bao phủ nợ xấu', dv: 'pct', gt: 'Số dư dự phòng chia cho nợ xấu. Trên 100% nghĩa là kể cả khi mất trắng toàn bộ nợ xấu, ngân hàng vẫn đã để dành đủ tiền bù.' },
    vcsh: { nhan: 'Vốn chủ sở hữu', dv: 'ty', gt: 'Phần tài sản thuộc về cổ đông sau khi trừ hết nợ. Dùng để tính giá trị sổ sách mỗi cổ phiếu (BVPS) và P/B.' },
    khongKyHan: { nhan: 'Tiền gửi không kỳ hạn của khách hàng', dv: 'ty', gt: 'Tiền khách để trong tài khoản thanh toán, ngân hàng trả lãi gần như bằng 0. Đây là phần chính của CASA.' },
    tyLeKKH: { nhan: 'Tỷ lệ không kỳ hạn / tiền gửi', dv: 'pct', gt: 'Tỷ lệ này giảm nghĩa là khách chuyển sang gửi có kỳ hạn, ngân hàng phải trả lãi nhiều hơn.' },
    nhom1: { nhan: 'Nhóm 1: Nợ đủ tiêu chuẩn', dv: 'ty', gt: 'Khoản vay trả đúng hạn, hoặc quá hạn dưới 10 ngày.' },
    nhom2: { nhan: 'Nhóm 2: Nợ cần chú ý', dv: 'ty', gt: 'Quá hạn từ 10 đến 90 ngày. Chưa tính là nợ xấu, nhưng là nơi nợ xấu tương lai bắt đầu.' },
    tyLeNhom2: { nhan: 'Tỷ lệ nợ nhóm 2', dv: 'pct', gt: 'Nợ cần chú ý chia cho tổng cho vay. Tăng là dấu hiệu sớm của nợ xấu.' },
    nhom3: { nhan: 'Nhóm 3: Nợ dưới tiêu chuẩn', dv: 'ty', gt: 'Quá hạn 91 đến 180 ngày. Thường là nợ vừa mới chuyển thành nợ xấu.' },
    nhom4: { nhan: 'Nhóm 4: Nợ nghi ngờ', dv: 'ty', gt: 'Quá hạn 181 đến 360 ngày.' },
    nhom5: { nhan: 'Nhóm 5: Nợ có khả năng mất vốn', dv: 'ty', gt: 'Quá hạn trên 360 ngày. Ngân hàng thường dùng dự phòng để xử lý nhóm này.' },
    noDaXuLy: { nhan: 'Nợ khó đòi đã xử lý (ngoại bảng)', dv: 'ty', gt: 'Nợ đã dùng dự phòng xóa khỏi bảng cân đối nhưng ngân hàng vẫn tiếp tục đòi. Phần đòi được sẽ thành lợi nhuận.' },
    xuLyDuPhong: { nhan: 'Nợ xấu xử lý bằng dự phòng trong kỳ', dv: 'ty', gt: 'Số nợ xấu ngân hàng dùng tiền dự phòng để xóa trong kỳ. Xử lý nhiều làm tỷ lệ nợ xấu trông thấp hơn.' }
  };

  var NHOM = [
    { tieuDe: '1. Quy mô và nguồn vốn', keys: ['tongTS', 'choVay', 'tangChoVay', 'tienGui', 'ldr', 'casa', 'tyLeCasa'] },
    { tieuDe: '2. Thu nhập và lợi nhuận', keys: ['nii', 'tangNii', 'toi', 'opex', 'cir', 'ppop', 'tangPpop', 'duPhongCP', 'tangDuPhong', 'lntt', 'tangLntt', 'lnst', 'lnstMe'] },
    { tieuDe: '3. Hiệu quả sinh lời', keys: ['nim', 'roe', 'roa'] },
    { tieuDe: '4. Chất lượng tài sản', keys: ['noXau', 'tyLeNoXau', 'duPhongSoDu', 'baoPhu'] }
  ];

  // ---------- Tiện ích ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function so(v, toiDa) {
    return Number(v).toLocaleString('vi-VN', { maximumFractionDigits: toiDa == null ? 2 : toiDa });
  }
  function dinhDang(v, dv) {
    if (dv === 'ty') return v >= 100000 ? so(v / 1000, 0) + ' nghìn tỷ' : so(v, 0) + ' tỷ';
    if (dv === 'tyDu') return so(v, 0) + ' tỷ';
    if (dv === 'tang') return (v > 0 ? '+' : '') + so(v, 1) + '%';
    if (dv === 'pct') return so(v, 2) + '%';
    if (dv === 'dong') return so(v, 0) + ' đ';
    if (dv === 'lan') return so(v, 2) + ' lần';
    return so(v);
  }

  // Lấy giá trị một chỉ số ở một kỳ. Nếu không có số công bố, thử tính từ số công bố khác.
  function lay(ky, key) {
    var s = ky.so || {};
    if (s[key] && s[key].v != null) return s[key];
    function co(k) { return s[k] && s[k].v != null ? s[k].v : null; }
    var a, b;
    switch (key) {
      case 'ldr':
        a = lay(ky, 'choVay'); b = lay(ky, 'tienGui');
        return a && b ? { v: a.v / b.v * 100, kieu: 'tinh', ghiChu: 'Cho vay ÷ tiền gửi' } : null;
      case 'cir':
        a = co('opex'); b = co('toi');
        return a != null && b ? { v: a / b * 100, kieu: 'tinh', ghiChu: 'Chi phí hoạt động ÷ tổng thu nhập hoạt động' } : null;
      case 'ppop':
        a = co('toi'); b = co('opex');
        return a != null && b != null ? { v: a - b, kieu: 'tinh', ghiChu: 'Tổng thu nhập hoạt động − chi phí hoạt động' } : null;
      case 'duPhongCP':
        a = co('ppop'); b = co('lntt');
        return a != null && b != null ? { v: a - b, kieu: 'tinh', ghiChu: 'LN trước dự phòng − LN trước thuế (sai số do làm tròn)' } : null;
      case 'tyLeNoXau':
        a = co('noXau'); b = co('choVay');
        return a != null && b ? { v: a / b * 100, kieu: 'tinh', ghiChu: 'Nợ xấu ÷ cho vay' } : null;
      case 'baoPhu':
        a = co('duPhongSoDu'); b = co('noXau');
        return a != null && b ? { v: a / b * 100, kieu: 'tinh', ghiChu: 'Số dư dự phòng ÷ nợ xấu' } : null;
    }
    return null;
  }

  var NHAN_KIEU = { tinh: 'tự tính', 'ben-thu-ba': 'nguồn thứ ba', 'gia-dinh': 'giả định' };

  function o(d, dv) {
    if (!d) return '<span class="pt-trong">chưa có dữ liệu</span>';
    var html = '<span class="pt-so">' + dinhDang(d.v, dv) + '</span>';
    if (d.nguon) html += '<a class="pt-ref" href="#nguon-' + esc(d.nguon) + '">' + esc(d.nguon) + '</a>';
    if (d.kieu && NHAN_KIEU[d.kieu]) html += ' <span class="pt-kieu pt-kieu-' + esc(d.kieu) + '">' + NHAN_KIEU[d.kieu] + '</span>';
    if (d.ghiChu) html += '<div class="pt-ghichu">' + esc(d.ghiChu) + '</div>';
    return html;
  }

  // Kỳ gần nhất có số cho chỉ số key (tính từ mới về cũ)
  function ganNhat(cp, key, truocIdx) {
    var end = truocIdx == null ? cp.ky.length - 1 : truocIdx - 1;
    for (var i = end; i >= 0; i--) {
      var d = lay(cp.ky[i], key);
      if (d) return { d: d, ky: cp.ky[i], idx: i };
    }
    return null;
  }

  // ---------- Số đọc trực tiếp từ BCTC gốc ----------
  // Trả về {canDoi: {key: [kyNay, kySoSanh]}, ketQua: {...}} kèm các chỉ số tự tính
  function bctcTinh(cp) {
    var b = cp.bctc;
    if (!b) return null;
    var cd = {}, kq = {}, k;
    for (k in b.canDoi.so) cd[k] = b.canDoi.so[k].slice();
    for (k in b.ketQua.so) kq[k] = b.ketQua.so[k].slice();
    function moi(f) { return [0, 1].map(f); }
    if (cd.nhom3 && cd.nhom4 && cd.nhom5) cd.noXau = moi(function (i) { return cd.nhom3[i] + cd.nhom4[i] + cd.nhom5[i]; });
    if (cd.noXau && cd.choVay) cd.tyLeNoXau = moi(function (i) { return cd.noXau[i] / cd.choVay[i] * 100; });
    if (cd.nhom2 && cd.choVay) cd.tyLeNhom2 = moi(function (i) { return cd.nhom2[i] / cd.choVay[i] * 100; });
    if (cd.duPhongSoDu && cd.noXau) cd.baoPhu = moi(function (i) { return cd.duPhongSoDu[i] / cd.noXau[i] * 100; });
    if (cd.khongKyHan && cd.tienGui) cd.tyLeKKH = moi(function (i) { return cd.khongKyHan[i] / cd.tienGui[i] * 100; });
    if (kq.ppop && kq.opex) kq.toi = moi(function (i) { return kq.ppop[i] + kq.opex[i]; });
    if (kq.opex && kq.toi) kq.cir = moi(function (i) { return kq.opex[i] / kq.toi[i] * 100; });
    return { canDoi: cd, ketQua: kq };
  }
  var TU_TINH = { noXau: 1, tyLeNoXau: 1, tyLeNhom2: 1, baoPhu: 1, tyLeKKH: 1, toi: 1, cir: 1 };

  function veBctc(cp) {
    var t = bctcTinh(cp);
    if (!t) return '';
    var b = cp.bctc;
    function bang(cot, dl, keys) {
      var head = '<tr><th>Chỉ tiêu</th><th>' + esc(cot[0]) + '</th><th>' + esc(cot[1]) + '</th><th>Thay đổi</th></tr>';
      var rows = keys.filter(function (k) { return dl[k]; }).map(function (k) {
        var cs = CHI_SO[k], v = dl[k], dv = cs.dv === 'pct' ? 'pct' : 'tyDu';
        var doi;
        if (cs.dv === 'pct') {
          var d = v[0] - v[1];
          doi = (d > 0 ? '+' : '') + so2(d) + ' điểm %';
        } else {
          doi = v[1] ? dinhDang((v[0] / v[1] - 1) * 100, 'tang') : '';
        }
        return '<tr><th scope="row"><span class="pt-nhan" title="' + esc(cs.gt) + '">' + esc(cs.nhan) + '</span>' +
          (TU_TINH[k] ? ' <span class="pt-kieu pt-kieu-tinh">tự tính</span>' : '') + '</th>' +
          '<td><span class="pt-so">' + dinhDang(v[0], dv) + '</span></td><td>' + dinhDang(v[1], dv) + '</td><td>' + doi + '</td></tr>';
      }).join('');
      return '<div class="pt-cuon"><table class="pt-bang"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
    }
    function so2(x) { return so(x, 2); }
    return '<section class="pt-card"><h2>5. Đọc sâu ' + esc(b.ten) + '</h2>' +
      '<p class="pt-muted">Số đọc trực tiếp từ BCTC gốc <a class="pt-ref" href="#nguon-' + esc(b.nguon) + '">' + esc(b.nguon) + '</a>, đơn vị tỷ đồng, làm tròn từ triệu đồng. ' +
        '<b>Đây là số riêng lẻ</b> (chỉ ngân hàng mẹ), nên hơi khác số hợp nhất ở các bảng trên. Đừng trộn hai loại số khi so sánh.</p>' +
      '<h3 class="pt-h3">Bảng cân đối và chất lượng nợ</h3>' +
      bang(b.canDoi.cot, t.canDoi, ['vcsh', 'tongTS', 'choVay', 'tienGui', 'khongKyHan', 'tyLeKKH', 'nhom1', 'nhom2', 'tyLeNhom2', 'nhom3', 'nhom4', 'nhom5', 'noXau', 'tyLeNoXau', 'duPhongSoDu', 'baoPhu', 'noDaXuLy']) +
      '<h3 class="pt-h3">Kết quả kinh doanh</h3>' +
      bang(b.ketQua.cot, t.ketQua, ['nii', 'toi', 'opex', 'cir', 'ppop', 'duPhongCP', 'lntt', 'lnst', 'xuLyDuPhong']) +
      '<details class="pt-help"><summary>Vì sao phải xem từng nhóm nợ?</summary>' +
        '<p>Tỷ lệ nợ xấu chỉ là một con số tổng. Ngân hàng có thể giữ con số này thấp bằng cách dùng dự phòng để xóa nợ nhóm 5. Muốn biết nợ xấu <b>mới</b> có đang hình thành hay không, hãy xem <b>nhóm 2</b> (sắp thành nợ xấu) và <b>nhóm 3</b> (vừa thành nợ xấu).</p>' +
      '</details></section>';
  }

  // ---------- Cờ cảnh báo ----------
  function danhGia(cp) {
    var kq = [];
    function them(muc, ten, chiTiet, nguong) { kq.push({ muc: muc, ten: ten, chiTiet: chiTiet, nguong: nguong }); }
    function moTa(g, dv) { return dinhDang(g.d.v, dv) + ' (' + g.ky.ten + ')'; }

    var g = ganNhat(cp, 'tyLeNoXau');
    if (g) {
      var v = g.d.v;
      them(v < 1.5 ? 'xanh' : v <= 3 ? 'vang' : 'do', 'Tỷ lệ nợ xấu', moTa(g, 'pct'), 'Dưới 1,5% là tốt; 1,5–3% cần theo dõi; trên 3% là vượt mức NHNN yêu cầu');
      var t = ganNhat(cp, 'tyLeNoXau', g.idx);
      if (t) {
        var tang = g.d.v > t.d.v;
        them(tang ? 'vang' : 'xanh', 'Xu hướng nợ xấu', (tang ? 'Tăng' : 'Không tăng') + ': từ ' + moTa(t, 'pct') + ' lên ' + moTa(g, 'pct'), 'Nợ xấu tăng dần qua các kỳ là dấu hiệu cần chú ý');
      }
    }
    g = ganNhat(cp, 'baoPhu');
    if (g) {
      them(g.d.v >= 100 ? 'xanh' : g.d.v >= 70 ? 'vang' : 'do', 'Bao phủ nợ xấu', moTa(g, 'pct'), 'Từ 100% trở lên là đệm an toàn tốt; dưới 70% là mỏng');
    }
    g = ganNhat(cp, 'roe');
    if (g) {
      them(g.d.v >= 15 ? 'xanh' : g.d.v >= 10 ? 'vang' : 'do', 'ROE', moTa(g, 'pct'), 'Từ 15% trở lên là hiệu quả tốt; dưới 10% là thấp');
    }
    g = ganNhat(cp, 'cir');
    if (g) {
      them(g.d.v <= 35 ? 'xanh' : g.d.v <= 45 ? 'vang' : 'do', 'CIR (chi phí / thu nhập)', moTa(g, 'pct'), 'Dưới 35% là vận hành hiệu quả; trên 45% là tốn kém');
    }
    g = ganNhat(cp, 'nim');
    if (g) {
      var tn = ganNhat(cp, 'nim', g.idx);
      if (tn) {
        var giam = g.d.v < tn.d.v;
        them(giam ? 'vang' : 'xanh', 'Xu hướng NIM', (giam ? 'Giảm' : 'Không giảm') + ': ' + moTa(tn, 'pct') + ' → ' + moTa(g, 'pct'), 'NIM giảm nghĩa là biên lãi bị thu hẹp');
      }
    }
    g = ganNhat(cp, 'ldr');
    if (g) {
      them(g.d.v <= 90 ? 'xanh' : 'vang', 'Cho vay / Tiền gửi', moTa(g, 'pct') + (g.d.v > 100 ? '. Ngân hàng cho vay nhiều hơn số tiền khách gửi, nên phải dùng thêm nguồn vốn khác (giấy tờ có giá, vay liên ngân hàng). Cần xem thêm tỷ lệ LDR chính thức trong BCTC.' : ''), 'Dưới 90% là thoải mái. Trên mức đó cần tìm hiểu thêm. Đây là phép chia đơn giản, không phải LDR theo công thức NHNN, nên công cụ không gắn cờ đỏ');
    }
    g = ganNhat(cp, 'tangLntt');
    if (g) {
      them(g.d.v > 0 ? 'xanh' : 'do', 'Lợi nhuận trước thuế', moTa(g, 'tang') + ' so với cùng kỳ', 'Lợi nhuận tăng là dấu hiệu tốt');
    }
    // Lợi nhuận tăng nhờ giảm dự phòng?
    cp.ky.forEach(function (ky) {
      var dp = lay(ky, 'tangDuPhong'), ln = lay(ky, 'tangLntt'), pp = lay(ky, 'tangPpop');
      if (dp && ln && pp && dp.v < 0 && ln.v > 0 && pp.v < ln.v / 2) {
        them('vang', 'Chất lượng lợi nhuận ' + ky.ten,
          'LN trước thuế tăng ' + dinhDang(ln.v, 'tang') + ', nhưng LN trước dự phòng chỉ tăng ' + dinhDang(pp.v, 'tang') + ' và chi phí dự phòng giảm ' + so(-dp.v, 1) + '%' + '. Phần lớn mức tăng lợi nhuận đến từ việc trích dự phòng ít đi, không phải từ kinh doanh cốt lõi.',
          'Lợi nhuận bền vững nên đến từ thu nhập cốt lõi tăng, không chỉ từ trích dự phòng ít đi');
      }
      if (dp && ln && dp.v > 0 && ln.v > 0 && dp.v >= ln.v) {
        them('vang', 'Dự phòng ' + ky.ten, 'Chi phí dự phòng tăng ' + dinhDang(dp.v, 'tang') + ', nhanh hơn lợi nhuận (' + dinhDang(ln.v, 'tang') + ')', 'Dự phòng tăng nhanh có thể báo hiệu ngân hàng lo ngại nợ xấu');
      }
    });
    // Từ BCTC gốc (riêng lẻ)
    var t = bctcTinh(cp);
    if (t) {
      var cd = t.canDoi, cot = cp.bctc.canDoi.cot.map(function (c) { return c.replace(/ \(.*\)/, ''); }), nhanB = ' (' + cp.bctc.ten + ')';
      if (cd.tyLeNhom2) {
        var tang2 = cd.tyLeNhom2[0] > cd.tyLeNhom2[1];
        them(tang2 ? 'vang' : 'xanh', 'Nợ cần chú ý (nhóm 2)' + nhanB,
          (tang2 ? 'Tăng' : 'Không tăng') + ': ' + so(cd.tyLeNhom2[1]) + '% (' + cot[1] + ') → ' + so(cd.tyLeNhom2[0]) + '% (' + cot[0] + ')',
          'Nợ nhóm 2 tăng là dấu hiệu sớm của nợ xấu trong các quý tới');
      }
      if (cd.nhom3 && cd.nhom3[1]) {
        var g3 = (cd.nhom3[0] / cd.nhom3[1] - 1) * 100;
        them(g3 > 50 ? 'vang' : 'xanh', 'Nợ xấu mới hình thành (nhóm 3)' + nhanB,
          'Từ ' + so(cd.nhom3[1], 0) + ' tỷ lên ' + so(cd.nhom3[0], 0) + ' tỷ (' + dinhDang(g3, 'tang') + ')' +
          (cp.bctc.ketQua.so.xuLyDuPhong ? '. Trong kỳ ngân hàng đã dùng dự phòng xóa ' + so(cp.bctc.ketQua.so.xuLyDuPhong[0], 0) + ' tỷ nợ xấu, nên tỷ lệ nợ xấu tổng chỉ tăng nhẹ.' : ''),
          'Nhóm 3 tăng mạnh nghĩa là có nhiều khoản vay vừa chuyển thành nợ xấu');
      }
      if (cd.tyLeKKH) {
        var giamK = cd.tyLeKKH[0] < cd.tyLeKKH[1];
        them(giamK ? 'vang' : 'xanh', 'Tiền gửi không kỳ hạn' + nhanB,
          (giamK ? 'Giảm' : 'Không giảm') + ': ' + so(cd.tyLeKKH[1]) + '% → ' + so(cd.tyLeKKH[0]) + '% tổng tiền gửi',
          'Tỷ lệ này giảm nghĩa là chi phí vốn của ngân hàng có xu hướng tăng');
      }
    }
    return kq;
  }

  // ---------- Định giá ----------
  function khoaLuu(cp, k) { return 'pt-' + cp.ma + '-' + k; }
  function docLuu(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ghiLuu(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function veDinhGia(cp) {
    var gia = cp.thiTruong.gia, soCP = cp.thiTruong.soCP;
    var lk = null;
    for (var i = cp.ky.length - 1; i >= 0; i--) {
      if (cp.ky[i].loai === 'luy-ke' && lay(cp.ky[i], 'lnstMe')) { lk = cp.ky[i]; break; }
    }
    var vg = ganNhat(cp, 'vcsh');
    var vcshCongBo = vg ? vg.d : cp.thiTruong.vcsh;
    var pe3 = cp.thiTruong.peThamKhao;

    return '' +
      '<section class="pt-card"><h2>6. Định giá: giá này đắt hay rẻ?</h2>' +
      '<p class="pt-muted">Ô có sẵn số là số đã công bố. Ô trống là số chưa tìm được từ nguồn uy tín: bạn tự điền từ BCTC (hướng dẫn ở mỗi ô). Bạn điền gì thì trình duyệt lưu lại trên máy này.</p>' +
      '<div class="pt-form">' +
        '<label>Giá cổ phiếu (đồng)<input type="number" id="pt-gia" inputmode="numeric" value="' + esc(docLuu(khoaLuu(cp, 'gia')) || gia.v) + '">' +
          '<small>Mặc định: giá đóng cửa ' + esc(gia.ghiChu ? gia.ghiChu.replace('Giá đóng cửa ', '') : '') + ' <a class="pt-ref" href="#nguon-' + esc(gia.nguon) + '">' + esc(gia.nguon) + '</a>. Bạn tự cập nhật giá mới.</small></label>' +
        '<label>Vốn chủ sở hữu của cổ đông mẹ (tỷ đồng)<input type="number" id="pt-vcsh" inputmode="numeric" placeholder="chưa có dữ liệu" value="' + esc(docLuu(khoaLuu(cp, 'vcsh')) || (vcshCongBo ? vcshCongBo.v : '')) + '">' +
          '<small>' + (vcshCongBo ? 'Mặc định: ' + so(vcshCongBo.v, 0) + ' tỷ <a class="pt-ref" href="#nguon-' + esc(vcshCongBo.nguon) + '">' + esc(vcshCongBo.nguon) + '</a>. ' + esc(vcshCongBo.ghiChu || '') + ' ' : '') +
          'Khi có BCTC hợp nhất, lấy ở <b>Bảng cân đối kế toán hợp nhất</b>, dòng "Vốn chủ sở hữu" (trừ phần "Lợi ích của cổ đông không kiểm soát" nếu có).</small></label>' +
        '<label>LNST cổ đông mẹ 4 quý gần nhất (tỷ đồng)<input type="number" id="pt-ln4q" inputmode="numeric" placeholder="chưa có dữ liệu" value="' + esc(docLuu(khoaLuu(cp, 'ln4q')) || '') + '">' +
          '<small>Cộng "Lợi nhuận sau thuế của cổ đông ngân hàng mẹ" của 4 quý gần nhất, lấy từ BCTC từng quý.</small></label>' +
        (lk ? '<label class="pt-check"><input type="checkbox" id="pt-giadinh"' + (docLuu(khoaLuu(cp, 'giadinh')) === '1' ? ' checked' : '') + '> Khi ô trên trống, dùng <b>giả định</b>: lợi nhuận cả năm = ' + esc(lk.ten) + ' × 4/3</label>' : '') +
      '</div>' +
      '<div class="pt-so-ky" id="pt-dinhgia-kq"></div>' +
      '<p class="pt-muted">Số cổ phiếu: ' + so(soCP.v / 1e6, 0) + ' triệu <a class="pt-ref" href="#nguon-' + esc(soCP.nguon) + '">' + esc(soCP.nguon) + '</a> <span class="pt-kieu pt-kieu-tinh">tự tính</span> (' + esc(soCP.ghiChu) + ')' +
        (pe3 ? '<br>Để đối chiếu: ' + esc(pe3.ghiChu) + ' là <b>' + so(pe3.v) + ' lần</b> <a class="pt-ref" href="#nguon-' + esc(pe3.nguon) + '">' + esc(pe3.nguon) + '</a> <span class="pt-kieu pt-kieu-ben-thu-ba">nguồn thứ ba</span>' : '') +
      '</p>' +
      '<details class="pt-help"><summary>Đọc P/E và P/B thế nào?</summary>' +
        '<p><b>P/E</b> = giá ÷ lợi nhuận mỗi cổ phiếu (EPS). P/E = 6 nghĩa là bạn trả 6 đồng cho mỗi 1 đồng lãi hằng năm. Nếu lợi nhuận giữ nguyên, sau khoảng 6 năm lợi nhuận cộng dồn bằng số tiền bạn đã bỏ ra.</p>' +
        '<p><b>P/B</b> = giá ÷ giá trị sổ sách mỗi cổ phiếu (BVPS). Với ngân hàng, P/B thường quan trọng hơn P/E. P/B = 1 nghĩa là bạn mua đúng bằng giá trị vốn ghi trên sổ sách.</p>' +
        '<p>Một con số riêng lẻ không nói được đắt hay rẻ. Phải <b>so sánh</b>: với P/E, P/B trung bình nhiều năm của chính CTG, và với các ngân hàng cùng nhóm (VCB, BID). Phần so sánh này chưa có trong bản đầu tiên.</p>' +
      '</details>' +
      '</section>';
  }

  function tinhDinhGia(cp) {
    var out = document.getElementById('pt-dinhgia-kq');
    if (!out) return;
    var gia = parseFloat(document.getElementById('pt-gia').value);
    var vcsh = parseFloat(document.getElementById('pt-vcsh').value);
    var ln4q = parseFloat(document.getElementById('pt-ln4q').value);
    var cb = document.getElementById('pt-giadinh');
    var soCP = cp.thiTruong.soCP.v;
    var lnKieu = 'tinh';
    if (!(ln4q > 0) && cb && cb.checked) {
      for (var i = cp.ky.length - 1; i >= 0; i--) {
        var k = cp.ky[i];
        if (k.loai === 'luy-ke' && lay(k, 'lnstMe')) {
          var thang = parseInt(k.id, 10) || 9;
          ln4q = lay(k, 'lnstMe').v * 12 / thang; lnKieu = 'gia-dinh'; break;
        }
      }
    }
    function the(nhan, gt, kieu, ghiChu) {
      return '<div class="pt-o"><div class="pt-o-nhan">' + nhan + '</div><div class="pt-o-gt">' + gt +
        (kieu ? ' <span class="pt-kieu pt-kieu-' + kieu + '">' + NHAN_KIEU[kieu] + '</span>' : '') + '</div>' +
        (ghiChu ? '<div class="pt-ghichu">' + ghiChu + '</div>' : '') + '</div>';
    }
    var trong = '<span class="pt-trong">chưa có dữ liệu</span>';
    var html = '';
    html += the('Vốn hóa', gia > 0 ? so(gia * soCP / 1e9, 0) + ' tỷ đồng' : trong, 'tinh');
    var eps = ln4q > 0 ? ln4q * 1e9 / soCP : null;
    var epsGhiChu = lnKieu === 'gia-dinh' ? 'Từ lợi nhuận giả định ' + so(ln4q, 0) + ' tỷ' : '';
    var e3 = cp.thiTruong.epsThamKhao;
    if (!eps && e3) {
      eps = e3.v; lnKieu = 'ben-thu-ba';
      epsGhiChu = e3.ghiChu + ' (' + e3.nguon + '). Điền ô lợi nhuận 4 quý ở trên để thay bằng số bạn tự kiểm tra.';
    }
    html += the('EPS (lãi mỗi cổ phiếu)', eps ? dinhDang(eps, 'dong') : trong, eps ? lnKieu : null, epsGhiChu);
    html += the('P/E', eps && gia > 0 ? dinhDang(gia / eps, 'lan') : trong, eps && gia > 0 ? lnKieu : null);
    var b = layBvps(cp);
    html += the('BVPS (giá trị sổ sách mỗi cổ phiếu)', b ? dinhDang(b.v, 'dong') : trong, b ? b.kieu : null, b ? b.ghiChu : '');
    html += the('P/B', b && gia > 0 ? dinhDang(gia / b.v, 'lan') : trong, b && gia > 0 ? b.kieu : null,
      b ? '' : 'Cần nhập vốn chủ sở hữu ở trên');
    out.innerHTML = html;

    ghiLuu(khoaLuu(cp, 'gia'), document.getElementById('pt-gia').value);
    ghiLuu(khoaLuu(cp, 'vcsh'), document.getElementById('pt-vcsh').value);
    ghiLuu(khoaLuu(cp, 'ln4q'), document.getElementById('pt-ln4q').value);
    if (cb) ghiLuu(khoaLuu(cp, 'giadinh'), cb.checked ? '1' : '0');
    tinhMayTinh(cp);
  }

  // Giá trị sổ sách mỗi cổ phiếu: ưu tiên vốn chủ sở hữu bạn nhập, nếu trống thì suy từ P/B tham khảo
  function layBvps(cp) {
    var el = document.getElementById('pt-vcsh');
    var vcsh = el ? parseFloat(el.value) : NaN;
    if (vcsh > 0) return { v: vcsh * 1e9 / cp.thiTruong.soCP.v, kieu: 'tinh', ghiChu: 'Vốn chủ sở hữu ở ô trên ÷ số cổ phiếu' };
    var pb = cp.thiTruong.pbThamKhao, g = cp.thiTruong.gia;
    if (pb && g) return {
      v: g.v / pb.v, kieu: 'ben-thu-ba',
      ghiChu: 'Suy ra từ P/B ' + so(pb.v) + ' (' + pb.nguon + ') tại giá ' + so(g.v, 0) + ' đ. Nhập vốn chủ sở hữu từ BCTC để thay bằng số chắc chắn hơn.'
    };
    return null;
  }

  // ---------- Máy tính: giá này đủ hấp dẫn chưa? ----------
  var KICH_BAN = [
    { id: 'xau', ten: 'Xấu', roe: 15, g: 5 },
    { id: 'cs', ten: 'Cơ sở', roe: 18, g: 7 },
    { id: 'tot', ten: 'Tốt', roe: 21, g: 8 }
  ];
  function oNhap(id, macDinh, cp) {
    var v = docLuu(khoaLuu(cp, 'mt-' + id));
    return '<input type="number" step="0.5" inputmode="decimal" id="mt-' + id + '" value="' + esc(v != null && v !== '' ? v : macDinh) + '">';
  }
  function veMayTinh(cp) {
    var moc = cp.ky.filter(function (k) { return lay(k, 'roe'); })
      .map(function (k) { return k.ten + ': ' + dinhDang(lay(k, 'roe').v, 'pct') + ' [' + lay(k, 'roe').nguon + ']'; }).join('; ');
    return '<section class="pt-card"><h2>7. Giá này đủ hấp dẫn để mua chưa?</h2>' +
      '<p class="pt-muted">Máy tính dùng <b>giả định của chính bạn</b>. Các ô dưới đây đều là giả định, đang điền sẵn <b>số ví dụ</b>. Hãy sửa theo suy nghĩ của bạn. Kết quả chỉ đúng khi giả định đúng.</p>' +
      '<div class="pt-form">' +
        '<label>Lợi nhuận bạn đòi hỏi mỗi năm, r (%)' + oNhap('r', 15, cp) +
          '<small>Cách chọn: lấy lãi tiết kiệm 12 tháng, cộng thêm 6–8% bù cho rủi ro cổ phiếu. Đòi hỏi càng cao thì giá mua tối đa càng thấp.</small></label>' +
        '<label>Biên an toàn (%)' + oNhap('bien', 20, cp) +
          '<small>Mua thấp hơn giá trị hợp lý bao nhiêu % để phòng khi giả định sai. Thường dùng 20–30%.</small></label>' +
      '</div>' +
      '<div class="pt-cuon"><table class="pt-bang pt-kb"><thead><tr><th>Kịch bản</th><th>ROE dài hạn (%)</th><th>Tăng trưởng dài hạn g (%)</th></tr></thead><tbody>' +
        KICH_BAN.map(function (k) {
          return '<tr><th scope="row">' + k.ten + '</th><td>' + oNhap(k.id + '-roe', k.roe, cp) + '</td><td>' + oNhap(k.id + '-g', k.g, cp) + '</td></tr>';
        }).join('') +
      '</tbody></table></div>' +
      '<p class="pt-muted">Mốc ROE đã công bố: ' + esc(moc || 'chưa có dữ liệu') + '. Kịch bản xấu nên thấp hơn mức thấp nhất từng thấy, vì ROE ngân hàng giảm mạnh khi kinh tế xấu và nợ xấu tăng. g nên thấp hơn r và không quá tốc độ tăng trưởng kinh tế danh nghĩa trong dài hạn.</p>' +
      '<div id="mt-kq"></div>' +
      '<details class="pt-help"><summary>Công thức máy tính dùng</summary>' +
        '<p><b>P/B hợp lý</b> = (ROE − g) ÷ (r − g). Ngân hàng làm ra lợi nhuận trên vốn càng cao so với mức bạn đòi hỏi thì càng đáng giá hơn giá trị sổ sách.</p>' +
        '<p><b>Giá trị hợp lý</b> = P/B hợp lý × giá trị sổ sách mỗi cổ phiếu (BVPS).</p>' +
        '<p><b>Giá mua tối đa</b> = giá trị hợp lý × (1 − biên an toàn).</p>' +
        '<p><b>Lợi nhuận kỳ vọng nếu mua ở giá hiện tại</b> = g + (ROE − g) ÷ P/B hiện tại. Đây là mức lợi nhuận mỗi năm bạn có thể kỳ vọng nếu kịch bản đó xảy ra, để so với r.</p>' +
        '<p>Công thức giả định ROE và g giữ ổn định rất lâu. Thực tế không như vậy, nên hãy coi kết quả là một khoảng giá trị, không phải một con số chính xác.</p>' +
      '</details></section>';
  }
  function tinhMayTinh(cp) {
    var out = document.getElementById('mt-kq');
    if (!out) return;
    function val(id) {
      var el = document.getElementById('mt-' + id);
      ghiLuu(khoaLuu(cp, 'mt-' + id), el.value);
      return parseFloat(el.value);
    }
    var r = val('r'), bien = val('bien');
    var gia = parseFloat(document.getElementById('pt-gia').value);
    var b = layBvps(cp);
    if (!b || !(gia > 0)) { out.innerHTML = '<p class="pt-trong">Cần giá cổ phiếu và vốn chủ sở hữu (mục 6) để tính.</p>'; return; }
    var pbNay = gia / b.v, dat = 0, hopLe = 0;
    var rows = KICH_BAN.map(function (k) {
      var roe = val(k.id + '-roe'), g = val(k.id + '-g');
      if (!(r > g) || isNaN(roe) || isNaN(g)) {
        return '<tr><th scope="row">' + k.ten + '</th><td colspan="5" class="pt-trong">Cần r lớn hơn g</td></tr>';
      }
      hopLe++;
      var pbHL = (roe - g) / (r - g);
      var gtri = pbHL * b.v;
      var giaMax = gtri * (1 - (bien || 0) / 100);
      var lnKyVong = g + (roe - g) / pbNay;
      var ok = gia <= giaMax;
      if (ok) dat++;
      return '<tr><th scope="row">' + k.ten + '</th>' +
        '<td>' + dinhDang(pbHL, 'lan') + '</td>' +
        '<td>' + dinhDang(gtri, 'dong') + '</td>' +
        '<td><b>' + dinhDang(giaMax, 'dong') + '</b></td>' +
        '<td>' + so(lnKyVong, 1) + '%/năm</td>' +
        '<td>' + (ok ? '🟢 Đạt' : '🔴 Chưa đạt') + '<div class="pt-ghichu">' +
          (ok ? 'Giá thấp hơn giá mua tối đa ' + so((1 - gia / giaMax) * 100, 1) + '%' : 'Giá cao hơn giá mua tối đa ' + so((gia / giaMax - 1) * 100, 1) + '%') + '</div></td></tr>';
    }).join('');
    out.innerHTML =
      '<p class="pt-muted">Đang dùng giá <b>' + so(gia, 0) + ' đ</b>, BVPS <b>' + so(b.v, 0) + ' đ</b> <span class="pt-kieu pt-kieu-' + b.kieu + '">' + NHAN_KIEU[b.kieu] + '</span>, nên P/B hiện tại là <b>' + so(pbNay) + ' lần</b>.</p>' +
      '<div class="pt-cuon"><table class="pt-bang"><thead><tr><th>Kịch bản</th><th>P/B hợp lý</th><th>Giá trị hợp lý</th><th>Giá mua tối đa</th><th>Lợi nhuận kỳ vọng ở giá hiện tại</th><th>So với giá hiện tại</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (hopLe ? '<p class="pt-tongket">Theo giả định của bạn, giá ' + so(gia, 0) + ' đ đạt yêu cầu ở <b>' + dat + '/' + hopLe + '</b> kịch bản.</p>' +
        '<p class="pt-muted">Cách đọc: đạt cả kịch bản Xấu nghĩa là giá vẫn ổn ngay cả khi mọi thứ không thuận lợi. Chỉ đạt kịch bản Tốt nghĩa là bạn đang trả tiền cho sự lạc quan. Đây là kết quả của phép tính trên giả định, không phải khuyến nghị mua hay bán.</p>' : '');
  }

  // ---------- Nhật ký ----------
  function veNhatKy(cp) {
    return '<section class="pt-card"><h2>9. Nhật ký quyết định</h2>' +
      '<p class="pt-muted">Viết ra <b>vì sao</b> bạn mua (hoặc không mua) và <b>khi nào</b> bạn sẽ bán hoặc xem lại. Sau vài tháng, đọc lại để biết mình đúng hay sai ở đâu. Nhật ký chỉ lưu trên trình duyệt của máy này, không gửi đi đâu.</p>' +
      '<div class="pt-form">' +
        '<label>Quyết định<select id="nk-qd"><option>Chưa quyết định</option><option>Mua</option><option>Không mua</option><option>Bán</option></select></label>' +
        '<label>Giá tại thời điểm ghi (đồng)<input type="number" id="nk-gia" inputmode="numeric"></label>' +
        '<label>Lý do (dựa trên số liệu nào ở trên?)<textarea id="nk-lydo" rows="3"></textarea></label>' +
        '<label>Điều kiện để bán hoặc xem lại (ví dụ: nợ xấu vượt 2%, ROE dưới 15%)<textarea id="nk-dieukien" rows="2"></textarea></label>' +
        '<button type="button" id="nk-luu" class="pt-btn">Lưu ghi chép</button>' +
      '</div><div id="nk-ds"></div></section>';
  }
  function dsNhatKy(cp) {
    try { return JSON.parse(docLuu(khoaLuu(cp, 'nhatky')) || '[]'); } catch (e) { return []; }
  }
  function veDsNhatKy(cp) {
    var ds = dsNhatKy(cp), el = document.getElementById('nk-ds');
    if (!el) return;
    if (!ds.length) { el.innerHTML = '<p class="pt-muted">Chưa có ghi chép nào.</p>'; return; }
    el.innerHTML = ds.map(function (m, i) {
      return '<div class="pt-nk"><div class="pt-nk-dau"><b>' + esc(m.ngay) + ' · ' + esc(m.qd) + '</b>' +
        (m.gia ? ' · giá ' + so(m.gia, 0) + ' đ' : '') +
        ' <button type="button" class="pt-xoa" data-i="' + i + '" aria-label="Xóa ghi chép">Xóa</button></div>' +
        (m.lydo ? '<div><i>Lý do:</i> ' + esc(m.lydo) + '</div>' : '') +
        (m.dieukien ? '<div><i>Xem lại khi:</i> ' + esc(m.dieukien) + '</div>' : '') + '</div>';
    }).join('');
  }

  // ---------- Vẽ trang ----------
  function veBang(cp, nhom) {
    var head = '<tr><th>Chỉ số</th>' + cp.ky.map(function (k) {
      return '<th>' + esc(k.ten) + '<div class="pt-ghichu">chốt ' + esc(k.ngayChot) + '</div></th>';
    }).join('') + '</tr>';
    var rows = nhom.keys.map(function (key) {
      var cs = CHI_SO[key];
      return '<tr><th scope="row"><span class="pt-nhan" title="' + esc(cs.gt) + '">' + esc(cs.nhan) + '</span></th>' +
        cp.ky.map(function (k) { return '<td>' + o(lay(k, key), cs.dv) + '</td>'; }).join('') + '</tr>';
    }).join('');
    return '<section class="pt-card"><h2>' + esc(nhom.tieuDe) + '</h2><div class="pt-cuon"><table class="pt-bang"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div></section>';
  }

  function ve(ma) {
    var cp = KHO[ma];
    if (!cp) { app.innerHTML = '<p>Chưa có dữ liệu cho mã này.</p>'; return; }
    var maList = Object.keys(KHO);
    var co = danhGia(cp);
    var dem = { xanh: 0, vang: 0, do: 0 };
    co.forEach(function (c) { dem[c.muc]++; });
    var BIEU = { xanh: '🟢', vang: '🟡', do: '🔴' };

    var html = '';
    html += '<div class="pt-dau">';
    if (maList.length > 1) {
      html += '<label class="pt-chon">Mã: <select id="pt-ma">' + maList.map(function (m) {
        return '<option' + (m === ma ? ' selected' : '') + '>' + esc(m) + '</option>';
      }).join('') + '</select></label>';
    }
    html += '<h1>' + esc(cp.ma) + ' <span class="pt-muted">· ' + esc(cp.san) + '</span></h1>' +
      '<p class="pt-ten">' + esc(cp.ten) + '</p>' +
      '<p class="pt-muted">Dữ liệu cập nhật ' + esc(cp.capNhat) + '. Số trong bảng là số hợp nhất do ngân hàng công bố, được trích qua các bài báo ở mục Nguồn.</p>' +
      '</div>';

    html += '<div class="pt-luuy"><b>Đọc trang này thế nào?</b> Số kèm mã như <a class="pt-ref" href="#nguon-S1">S1</a> là số đã công bố, bấm vào để xem nguồn. ' +
      '<span class="pt-kieu pt-kieu-tinh">tự tính</span> là số công cụ tính từ số công bố. ' +
      '<span class="pt-kieu pt-kieu-ben-thu-ba">nguồn thứ ba</span> là số do trang tổng hợp tự tính. ' +
      '<span class="pt-kieu pt-kieu-gia-dinh">giả định</span> là số dựa trên giả định, không phải số thật. ' +
      'Rê chuột hoặc chạm vào tên chỉ số để xem giải thích. Mục cuối trang giải thích tất cả các chỉ số.</div>';

    NHOM.forEach(function (n) { html += veBang(cp, n); });
    html += veBctc(cp);
    html += veDinhGia(cp);
    html += veMayTinh(cp);

    html += '<section class="pt-card"><h2>8. Tự động kiểm tra</h2>' +
      '<p class="pt-tongket">' + BIEU.xanh + ' ' + dem.xanh + ' tốt · ' + BIEU.vang + ' ' + dem.vang + ' cần chú ý · ' + BIEU.do + ' ' + dem.do + ' đáng lo</p>' +
      '<ul class="pt-co">' + co.map(function (c) {
        return '<li class="pt-co-' + c.muc + '"><span class="pt-co-bieu">' + BIEU[c.muc] + '</span><div><b>' + esc(c.ten) + '</b>: ' + esc(c.chiTiet) +
          '<div class="pt-ghichu">Ngưỡng: ' + esc(c.nguong) + '</div></div></li>';
      }).join('') + '</ul>' +
      '<p class="pt-muted">Các ngưỡng trên là mức tham khảo phổ biến khi phân tích ngân hàng Việt Nam, không phải chuẩn tuyệt đối. Mỗi lượt kiểm tra dùng kỳ gần nhất có dữ liệu. Thiếu số thì bỏ qua lượt kiểm tra đó.</p>' +
      '</section>';

    html += veNhatKy(cp);

    html += '<section class="pt-card"><h2>Giải thích chỉ số</h2><dl class="pt-dl">' +
      Object.keys(CHI_SO).map(function (k) { return '<dt>' + esc(CHI_SO[k].nhan) + '</dt><dd>' + esc(CHI_SO[k].gt) + '</dd>'; }).join('') +
      '</dl></section>';

    html += '<section class="pt-card"><h2>Nguồn</h2><ol class="pt-nguon">' +
      Object.keys(cp.nguon).map(function (k) {
        var n = cp.nguon[k];
        var ten = n.url ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">' + esc(n.ten) + '</a>' : esc(n.ten);
        return '<li id="nguon-' + esc(k) + '"><b>' + esc(k) + '</b>: ' + ten + ' <span class="pt-muted">(' + esc(n.ngay) + ')</span></li>';
      }).join('') + '</ol>' +
      '<p class="pt-muted">Nguồn gốc nhất là BCTC đã kiểm toán, đăng tại investor.vietinbank.vn và trên HOSE. Khi số trên báo khác với BCTC, hãy tin BCTC.</p></section>';

    html += '<p class="pt-mienTru">Công cụ chỉ tổng hợp số liệu đã công bố để bạn tự đánh giá. Đây không phải khuyến nghị mua hay bán.</p>';

    app.innerHTML = html;

    // Sự kiện
    var sel = document.getElementById('pt-ma');
    if (sel) sel.addEventListener('change', function () { location.hash = sel.value; });
    ['pt-gia', 'pt-vcsh', 'pt-ln4q', 'pt-giadinh'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', function () { tinhDinhGia(cp); });
      if (el) el.addEventListener('change', function () { tinhDinhGia(cp); });
    });
    app.querySelectorAll('[id^="mt-"]').forEach(function (el) {
      el.addEventListener('input', function () { tinhMayTinh(cp); });
    });
    tinhDinhGia(cp);

    document.getElementById('nk-gia').value = document.getElementById('pt-gia').value;
    document.getElementById('nk-luu').addEventListener('click', function () {
      var m = {
        ngay: new Date().toLocaleDateString('vi-VN'),
        qd: document.getElementById('nk-qd').value,
        gia: parseFloat(document.getElementById('nk-gia').value) || null,
        lydo: document.getElementById('nk-lydo').value.trim(),
        dieukien: document.getElementById('nk-dieukien').value.trim()
      };
      var ds = dsNhatKy(cp); ds.unshift(m);
      ghiLuu(khoaLuu(cp, 'nhatky'), JSON.stringify(ds));
      document.getElementById('nk-lydo').value = '';
      document.getElementById('nk-dieukien').value = '';
      veDsNhatKy(cp);
    });
    document.getElementById('nk-ds').addEventListener('click', function (e) {
      var b = e.target.closest('.pt-xoa');
      if (!b || !confirm('Xóa ghi chép này?')) return;
      var ds = dsNhatKy(cp); ds.splice(+b.dataset.i, 1);
      ghiLuu(khoaLuu(cp, 'nhatky'), JSON.stringify(ds));
      veDsNhatKy(cp);
    });
    veDsNhatKy(cp);

    // Chạm vào tên chỉ số trên điện thoại: hiện giải thích
    app.querySelectorAll('.pt-nhan').forEach(function (el) {
      el.addEventListener('click', function () { alert(el.textContent + '\n\n' + el.title); });
    });
  }

  function maTuHash() {
    var h = decodeURIComponent(location.hash.replace('#', '')).toUpperCase();
    return KHO[h] ? h : Object.keys(KHO)[0];
  }
  window.addEventListener('hashchange', function () {
    if (KHO[decodeURIComponent(location.hash.replace('#', '')).toUpperCase()]) ve(maTuHash());
  });
  ve(maTuHash());
})();

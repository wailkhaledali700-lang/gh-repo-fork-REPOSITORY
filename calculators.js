window.App = window.App || {};
(function () {
  "use strict";
  var S = window.App.state;

  function _push(pushState, screen) {
    if (pushState === undefined) pushState = true;
    if (pushState) history.pushState({ screen: screen }, '');
  }

  /* =========================================================
     أدوات تحقق مشتركة
     - كانت الشروط القديمة `if (!value)` تقبل القيم السالبة
       (وزن -5 أو كرياتينين -1) وتُنتج نتائج سريرية غير صالحة.
     - الآن كل حقل رقمي له حد أدنى وأعلى منطقيان، ورسالة رفض
       واضحة قبل أي حساب.
     ========================================================= */

  function readNumber(id, min, max, label) {
    var el = document.getElementById(id);

    if (!el) {
      return { ok: false, message: "تعذّر قراءة الحقل: " + label + "." };
    }

    var raw = String(el.value == null ? "" : el.value).trim();

    if (!raw) {
      return { ok: false, message: "أدخل " + label + "." };
    }

    var value = Number(raw.replace(",", "."));

    if (!isFinite(value)) {
      return { ok: false, message: label + ": أدخل رقماً صحيحاً." };
    }

    if (value < min || value > max) {
      return {
        ok: false,
        message: label + ": القيمة يجب أن تكون بين " + min + " و" + max + "."
      };
    }

    return { ok: true, value: value };
  }

  function showError(id, message) {
    var box = document.getElementById(id);

    if (box) {
      box.innerHTML = '<span style="color:#b91c1c; font-weight:bold;">' + message + "</span>";
    }
  }

  function note(text) {
    return '<div style="margin-top:12px; font-size:12px; line-height:1.7; color:#64748b;">' + text + "</div>";
  }

  var CLINICAL_NOTE = note(
    "أداة مساعدة للقرار فقط، ولا تُغني عن التقييم السريري ولا تُستخدم وحدها لتحديد التشخيص أو العلاج."
  );

  /* =========================================================
     BMI
     ========================================================= */

  window.App.renderBmiCalc = function (pushState) {
    _push(pushState, 'tool_bmi');
    S.mainEl.innerHTML = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأدوات</button><h1>مؤشر كتلة الجسم (BMI)</h1></div><label class="search-label">الوزن (كجم)</label><input type="number" min="2" max="500" step="0.1" id="bmiWeight" class="search-input" placeholder="70"><label class="search-label">الطول (سم)</label><input type="number" min="30" max="250" step="0.1" id="bmiHeight" class="search-input" placeholder="175"><button class="secondary-button" id="calcBmi" style="width:100%; margin-top:15px; background:var(--primary); color:var(--on-primary,#06251f);">احسب</button><div id="bmiResult" style="margin-top:20px; font-size:18px; font-weight:bold; text-align:center;"></div></section>';
    document.getElementById("calcBmi").onclick = function () {
      var w = readNumber("bmiWeight", 2, 500, "الوزن (كجم)");
      if (!w.ok) { showError("bmiResult", w.message); return; }
      var h = readNumber("bmiHeight", 30, 250, "الطول (سم)");
      if (!h.ok) { showError("bmiResult", h.message); return; }

      var meters = h.value / 100;
      var b = (w.value / (meters * meters)).toFixed(1);
      var st = b < 18.5 ? "نقص" : b < 25 ? "طبيعي" : b < 30 ? "زيادة" : "سمنة";
      var c = b < 18.5 ? "#f59e0b" : b < 25 ? "#047857" : b < 30 ? "#f59e0b" : "#b91c1c";
      document.getElementById("bmiResult").innerHTML = '<span style="color:' + c + '; font-size:24px;">' + b + '</span> كجم/م²<br><span style="color:' + c + ';">' + st + "</span>" + CLINICAL_NOTE;
    };
  };

  /* =========================================================
     eGFR — معادلة MDRD المبسطة
     الوحدة الصحيحة للكرياتينين هي mg/dL، والناتج mL/min/1.73 m².
     ========================================================= */

  window.App.renderEgfrCalc = function (pushState) {
    _push(pushState, 'tool_egfr');
    S.mainEl.innerHTML = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأدوات</button><h1>eGFR</h1></div><label class="search-label">العمر (سنة، 18 وأكثر)</label><input type="number" min="18" max="120" step="1" id="egfrAge" class="search-input" placeholder="45"><label class="search-label">الكرياتينين (mg/dL)</label><input type="number" min="0.1" max="20" step="0.01" id="egfrCr" class="search-input" placeholder="1.2"><label class="search-label">الجنس</label><select id="egfrSex" class="search-input"><option value="1">ذكر</option><option value="0.742">أنثى</option></select><button class="secondary-button" id="calcEgfr" style="width:100%; margin-top:15px; background:var(--primary); color:var(--on-primary,#06251f);">احسب</button><div id="egfrResult" style="margin-top:20px; font-size:18px; font-weight:bold; text-align:center;"></div></section>';
    document.getElementById("calcEgfr").onclick = function () {
      var a = readNumber("egfrAge", 18, 120, "العمر (سنة)");
      if (!a.ok) { showError("egfrResult", a.message); return; }
      var cr = readNumber("egfrCr", 0.1, 20, "الكرياتينين (mg/dL)");
      if (!cr.ok) { showError("egfrResult", cr.message); return; }

      var sx = parseFloat(document.getElementById("egfrSex").value);
      if (sx !== 1 && sx !== 0.742) sx = 1;

      var e = (175 * Math.pow(cr.value, -1.154) * Math.pow(a.value, -0.203) * sx).toFixed(1);
      var st = e >= 90 ? "طبيعي أو مرتفع" : e >= 60 ? "انخفاض طفيف" : e >= 30 ? "انخفاض متوسط" : e >= 15 ? "انخفاض شديد" : "فشل كلوي";
      var c = e >= 90 ? "#047857" : e >= 60 ? "#f59e0b" : "#b91c1c";
      document.getElementById("egfrResult").innerHTML =
        '<span style="color:' + c + '; font-size:24px;">' + e + '</span> mL/min/1.73 m²<br><span style="color:' + c + ';">' + st + "</span>" +
        note("المعادلة المستخدمة: MDRD المبسطة (175 × Cr^-1.154 × العمر^-0.203 × 0.742 للإناث). لا تُستخدم للأطفال دون 18 سنة ولا للحوامل ولا لكتلة عضلية غير طبيعية، ولا تُعتمد وحدها لتصنيف مرض الكلى المزمن.") +
        CLINICAL_NOTE;
    };
  };

  /* =========================================================
     ABG — تصنيف مبدئي
     pH طبيعي لا ينفي اضطراب الحمض/القاعدة (تعويض أو اختلاط).
     ========================================================= */

  window.App.renderAbgCalc = function (pushState) {
    _push(pushState, 'tool_abg');
    S.mainEl.innerHTML = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأدوات</button><h1>🩸 ABG</h1></div><label class="search-label">pH</label><input type="number" min="6.8" max="7.8" step="0.01" id="abgPh" class="search-input" placeholder="7.40"><label class="search-label">PaCO2 (mmHg)</label><input type="number" min="10" max="100" step="1" id="abgPco2" class="search-input" placeholder="40"><label class="search-label">HCO3 (mmol/L)</label><input type="number" min="2" max="50" step="1" id="abgHco3" class="search-input" placeholder="24"><button class="secondary-button" id="calcAbg" style="width:100%; margin-top:15px; background:#0369a1; color:white;">تفسير</button><div id="abgResult" style="margin-top:20px; text-align:center;"></div></section>';
    document.getElementById("calcAbg").onclick = function () {
      var p = readNumber("abgPh", 6.8, 7.8, "pH");
      if (!p.ok) { showError("abgResult", p.message); return; }
      var co2 = readNumber("abgPco2", 10, 100, "PaCO2 (mmHg)");
      if (!co2.ok) { showError("abgResult", co2.message); return; }
      var hco3 = readNumber("abgHco3", 2, 50, "HCO3 (mmol/L)");
      if (!hco3.ok) { showError("abgResult", hco3.message); return; }

      var ph = p.value, paco2 = co2.value, bicarb = hco3.value;
      var r = "", c = "#102a2a";

      var acidemic = ph < 7.35;
      var alkalemic = ph > 7.45;
      var co2High = paco2 > 45, co2Low = paco2 < 35;
      var hco3Low = bicarb < 22, hco3High = bicarb > 26;

      if (acidemic) {
        c = "#b91c1c";
        if (co2High && hco3Low) r = "حماض مختلط (تنفسي + استقلابي)";
        else if (co2High) r = "حماض تنفسي";
        else if (hco3Low) r = "حماض استقلابي";
        else r = "حماض — يحتاج تقييماً إضافياً";
      } else if (alkalemic) {
        c = "#047857";
        if (co2Low && hco3High) r = "قلاء مختلط (تنفسي + استقلابي)";
        else if (co2Low) r = "قلاء تنفسي";
        else if (hco3High) r = "قلاء استقلابي";
        else r = "قلاء — يحتاج تقييماً إضافياً";
      } else if (co2High || co2Low || hco3Low || hco3High) {
        c = "#b45309";
        r = "pH ضمن المدى الطبيعي مع اضطراب محتمل في PaCO2 أو HCO3 (تعويض أو اضطراب مختلط) — لا تُفسَّر القيم منفردة";
      } else {
        r = "pH وPaCO2 وHCO3 ضمن المدى المرجعي التقريبي";
      }

      document.getElementById("abgResult").innerHTML =
        '<div style="background:var(--bg); padding:15px; border-radius:8px; border:1px solid var(--border); color:' + c + ';">' + r + "</div>" +
        note("تصنيف مبدئي فقط. لا يحسب هذا الإصدار التعويض المتوقع ولا فجوة الأنيونات ولا الفرق بين القيم المقاسة والمتوقعة، ولا يصلح لتفسير غازات الدم بشكل كامل.") +
        CLINICAL_NOTE;
    };
  };

  /* =========================================================
     السوائل — Holliday-Segar (سوائل صيانة)
     ========================================================= */

  window.App.renderFluidCalc = function (pushState) {
    _push(pushState, 'tool_fluid');
    S.mainEl.innerHTML = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأدوات</button><h1>💧 السوائل</h1></div><label class="search-label">الوزن (كجم)</label><input type="number" min="1" max="200" step="0.1" id="fluidW" class="search-input" placeholder="15"><button class="secondary-button" id="calcFluid" style="width:100%; margin-top:15px; background:#0369a1; color:white;">احسب</button><div id="fluidResult" style="margin-top:20px; text-align:center;"></div></section>';
    document.getElementById("calcFluid").onclick = function () {
      var w = readNumber("fluidW", 1, 200, "الوزن (كجم)");
      if (!w.ok) { showError("fluidResult", w.message); return; }

      var kg = w.value;
      var m = kg <= 10 ? kg * 100 : kg <= 20 ? 1000 + (kg - 10) * 50 : 1500 + (kg - 20) * 20;
      document.getElementById("fluidResult").innerHTML =
        '<div style="background:#e0f2fe; padding:15px; border-radius:8px; border:1px solid #bae6fd; color:#0369a1;">Holliday-Segar<br><br>سوائل الصيانة: <strong>' + m + ' مل/يوم</strong><br>المعدل: <strong>' + (m / 24).toFixed(1) + ' مل/ساعة</strong></div>' +
        note("هذا تقدير لسوائل الصيانة فقط، ولا يشمل تعويض الجفاف أو النقص أو الفقد المستمر، ولا يراعي القيود القلبية أو الكلوية أو نوع السائل.") +
        CLINICAL_NOTE;
    };
  };

  /* =========================================================
     جرعات الأطفال — إرشادية بالوزن فقط
     ========================================================= */

  window.App.renderPediatricDose = function (pushState) {
    _push(pushState, 'tool_ped');
    S.mainEl.innerHTML = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأدوات</button><h1>🧒 جرعات الأطفال</h1></div><label class="search-label">الوزن (كجم)</label><input type="number" min="1" max="100" step="0.1" id="pedW" class="search-input" placeholder="12"><label class="search-label">الدواء</label><select id="pedDrug" class="search-input"><option value="para">باراسيتامول</option><option value="ibu">إيبوبروفين</option><option value="amox">أموكسيسيلين</option></select><button class="secondary-button" id="calcPed" style="width:100%; margin-top:15px; background:#0369a1; color:white;">احسب</button><div id="pedResult" style="margin-top:20px; text-align:center;"></div></section>';
    document.getElementById("calcPed").onclick = function () {
      var w = readNumber("pedW", 1, 100, "الوزن (كجم)");
      if (!w.ok) { showError("pedResult", w.message); return; }

      var kg = w.value;
      var d = document.getElementById("pedDrug").value;
      var r = "";

      if (d === "para") {
        r = "باراسيتامول: 10-15 ملغ/كجم/جرعة.<br><strong>" + (kg * 10).toFixed(0) + "-" + (kg * 15).toFixed(0) + " ملغ/جرعة</strong>";
      } else if (d === "ibu") {
        r = "إيبوبروفين: 5-10 ملغ/كجم/جرعة.<br><strong>" + (kg * 5).toFixed(0) + "-" + (kg * 10).toFixed(0) + " ملغ/جرعة</strong>";
      } else {
        r = "أموكسيسيلين: 25-50 ملغ/كجم/يوم مقسّمة كل 8 ساعات.<br><strong>" + (kg * 25 / 3).toFixed(0) + "-" + (kg * 50 / 3).toFixed(0) + " ملغ كل 8 ساعات</strong>";
      }

      document.getElementById("pedResult").innerHTML =
        '<div style="background:#e0f2fe; padding:15px; border-radius:8px; border:1px solid #bae6fd; color:#0369a1;">' + r + '<br><br><small style="color:#b91c1c; font-weight:bold;">إرشادي فقط.</small></div>' +
        note("لا تُراعي هذه الأداة العمر ولا الاستطباب ولا التركيز الصيدلاني ولا الحد الأقصى للجرعة اليومية ولا مدة الاستخدام ولا وظائف الكبد والكلى ولا التداخلات. يجب اعتماد الجرعة من المرجع الدوائي المعتمد لكل دواء.") +
        CLINICAL_NOTE;
    };
  };

  /* =========================================================
     HEART
     ملاحظة: معيار عوامل الخطر = نقطتان عند ≥3 عوامل أو وجود
     مرض تصلب شرياني معروف، وليس «اثنان أو أكثر».
     ========================================================= */

  window.App.renderHeartScore = function (pushState) {
    _push(pushState, 'tool_heart');
    S.mainEl.innerHTML = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأدوات</button><h1>❤️ HEART</h1></div><label class="search-label">التاريخ</label><select id="hH" class="search-input"><option value="0">0 - غير مشكوك</option><option value="1">1 - مشكوك</option><option value="2">2 - نموذجي</option></select><label class="search-label">ECG</label><select id="hE" class="search-input"><option value="0">0 - طبيعي</option><option value="1">1 - غير نوعي</option><option value="2">2 - إقفاري</option></select><label class="search-label">العمر</label><select id="hA" class="search-input"><option value="0">0 - أقل من 45</option><option value="1">1 - 45-64</option><option value="2">2 - 65 وأكثر</option></select><label class="search-label">عوامل الخطر</label><select id="hR" class="search-input"><option value="0">0 - لا يوجد</option><option value="1">1 - عامل أو عاملان</option><option value="2">2 - ثلاثة وأكثر أو تصلب شرياني معروف</option></select><label class="search-label">التروبونين</label><select id="hT" class="search-input"><option value="0">0 - طبيعي</option><option value="1">1 - مرتفع قليلاً (1-3 أضعاف الحد)</option><option value="2">2 - مرتفع جداً (أكثر من 3 أضعاف)</option></select><button class="secondary-button" id="calcH" style="width:100%; margin-top:15px; background:#dc2626; color:white;">احسب</button><div id="hResult" style="margin-top:20px; text-align:center; font-weight:bold;"></div></section>';
    document.getElementById("calcH").onclick = function () {
      var t = parseInt(document.getElementById("hH").value, 10) + parseInt(document.getElementById("hE").value, 10) + parseInt(document.getElementById("hA").value, 10) + parseInt(document.getElementById("hR").value, 10) + parseInt(document.getElementById("hT").value, 10);
      var st = t <= 3 ? "منخفضة" : t <= 6 ? "متوسطة" : "عالية";
      var c = t <= 3 ? "#047857" : t <= 6 ? "#f59e0b" : "#b91c1c";
      document.getElementById("hResult").innerHTML =
        '<span style="color:' + c + '; font-size:24px;">' + t + ' / 10</span><br><span style="color:' + c + ';">' + st + "</span>" +
        note("التروبونين هنا يُقيَّم كنسبة إلى الحد الأعلى للمعمل؛ حدد القيمة حسب تقرير معملك. الدرجة أداة لتقدير خطر الأحداث القلبية الكبرى خلال 6 أسابيع ولا تُغني عن التقييم السريري.") +
        CLINICAL_NOTE;
    };
  };

  /* =========================================================
     Wells DVT — العناصر التسعة المعتمدة + التشخيص البديل
     ========================================================= */

  window.App.renderWellsScore = function (pushState) {
    _push(pushState, 'tool_wells');
    var items = [
      { v: 1, t: "سرطان نشط (علاج خلال 6 أشهر أو تلطيفي)" },
      { v: 1, t: "شلل أو ضعف أو تثبيت حديث للساق" },
      { v: 1, t: "ملازمة فراش 3 أيام أو أكثر، أو جراحة كبرى خلال 12 أسبوعاً" },
      { v: 1, t: "ألم على مسار الأوردة العميقة" },
      { v: 1, t: "تورم الساق كاملة" },
      { v: 1, t: "تورم الساق بفارق أكثر من 3 سم عن الساق الأخرى" },
      { v: 1, t: "وذمة انطباعية موضعية في الساق المصابة" },
      { v: 1, t: "أوردة سطحية متوسعة (غير الدوالي)" },
      { v: 1, t: "جلطة وريدية عميقة موثقة سابقاً" },
      { v: -2, t: "تشخيص بديل محتمل بقدر جلطة الأوردة العميقة أو أكثر" }
    ];

    var html = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأدوات</button><h1>🦵 Wells DVT</h1></div>';

    for (var i = 0; i < items.length; i++) {
      html += '<label style="display:flex; gap:10px; padding:8px;"><input type="checkbox" class="wchk" value="' + items[i].v + '"> ' + items[i].t + "</label>";
    }

    html += '<button class="secondary-button" id="calcW" style="width:100%; margin-top:15px; background:#dc2626; color:white;">احسب</button><div id="wResult" style="margin-top:20px; text-align:center; font-weight:bold;"></div></section>';
    S.mainEl.innerHTML = html;

    document.getElementById("calcW").onclick = function () {
      var boxes = document.querySelectorAll(".wchk:checked");
      var s = 0;

      for (var j = 0; j < boxes.length; j++) {
        s += parseInt(boxes[j].value, 10);
      }

      var st = s <= 0 ? "منخفضة" : s <= 2 ? "متوسطة" : "عالية";
      var c = s <= 0 ? "#047857" : s <= 2 ? "#f59e0b" : "#b91c1c";
      document.getElementById("wResult").innerHTML =
        '<span style="color:' + c + '; font-size:24px;">' + s + '</span><br><span style="color:' + c + ';">' + st + "</span>" +
        note("التصنيف: 0 أو أقل منخفضة، 1-2 متوسطة، 3 وأكثر عالية. النتيجة لا تحدد وحدها الحاجة إلى التصوير؛ تتبع المسار المعتمد في مؤسستك (مثل D-dimer أو Doppler حسب الحالة).") +
        CLINICAL_NOTE;
    };
  };

  /* =========================================================
     GCS
     ========================================================= */

  window.App.renderGcsCalc = function (pushState) {
    _push(pushState, 'tool_gcs');
    S.mainEl.innerHTML = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأدوات</button><h1>🧠 GCS</h1></div><label class="search-label">العين</label><select id="gE" class="search-input"><option value="4">4 - تلقائي</option><option value="3">3 - نداء</option><option value="2">2 - ألم</option><option value="1">1 - لا</option></select><label class="search-label">الكلام</label><select id="gV" class="search-input"><option value="5">5 - واعٍ</option><option value="4">4 - مشوش</option><option value="3">3 - كلمات غير مناسبة</option><option value="2">2 - أصوات</option><option value="1">1 - لا</option></select><label class="search-label">الحركة</label><select id="gM" class="search-input"><option value="6">6 - يطيع</option><option value="5">5 - يحدد</option><option value="4">4 - ينسحب</option><option value="3">3 - انثناء</option><option value="2">2 - امتداد</option><option value="1">1 - لا</option></select><button class="secondary-button" id="calcG" style="width:100%; margin-top:15px; background:#b91c1c; color:white;">احسب</button><div id="gResult" style="margin-top:20px; text-align:center; font-weight:bold;"></div></section>';
    document.getElementById("calcG").onclick = function () {
      var t = parseInt(document.getElementById("gE").value, 10) + parseInt(document.getElementById("gV").value, 10) + parseInt(document.getElementById("gM").value, 10);
      var st = t >= 13 ? "خفيفة" : t >= 9 ? "متوسطة" : "شديدة (غياب الوعي)";
      var c = t >= 13 ? "#047857" : t >= 9 ? "#f59e0b" : "#b91c1c";
      document.getElementById("gResult").innerHTML =
        '<span style="color:' + c + '; font-size:28px;">' + t + ' / 15</span><br><span style="color:' + c + ';">' + st + "</span>" +
        note("في المرضى المُنبَّبين يُسجَّل الكلام عادةً بحرف T. يجب تسجيل كل مكوّن منفصلاً، وتُقيَّم درجة 8 أو أقل كحالة تستدعي تقييماً عاجلاً للمجاري الهوائية.") +
        CLINICAL_NOTE;
    };
  };

  /* =========================================================
     CURB-65
     ========================================================= */

  window.App.renderCurb65Calc = function (pushState) {
    _push(pushState, 'tool_curb');
    S.mainEl.innerHTML = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأدوات</button><h1>🫁 CURB-65</h1></div>' +
      '<label style="display:flex; gap:10px; padding:8px;"><input type="checkbox" class="cchk" value="1"> تشوّش ذهني جديد</label>' +
      '<label style="display:flex; gap:10px; padding:8px;"><input type="checkbox" class="cchk" value="1"> يوريا الدم أكثر من 7 mmol/L</label>' +
      '<label style="display:flex; gap:10px; padding:8px;"><input type="checkbox" class="cchk" value="1"> معدل التنفس 30/دقيقة أو أكثر</label>' +
      '<label style="display:flex; gap:10px; padding:8px;"><input type="checkbox" class="cchk" value="1"> ضغط انقباضي أقل من 90 أو انبساطي 60 أو أقل</label>' +
      '<label style="display:flex; gap:10px; padding:8px;"><input type="checkbox" class="cchk" value="1"> العمر 65 سنة أو أكثر</label>' +
      '<button class="secondary-button" id="calcC" style="width:100%; margin-top:15px; background:#b91c1c; color:white;">احسب</button><div id="cResult" style="margin-top:20px; text-align:center; font-weight:bold;"></div></section>';
    document.getElementById("calcC").onclick = function () {
      var boxes = document.querySelectorAll(".cchk:checked");
      var s = 0;

      for (var j = 0; j < boxes.length; j++) {
        s += parseInt(boxes[j].value, 10);
      }

      var st = s <= 1 ? "منخفضة (علاج منزلي ممكن)" : s === 2 ? "متوسطة (تقييم بالمستشفى)" : "عالية (تقييم عاجل / عناية)";
      var c = s <= 1 ? "#047857" : s === 2 ? "#f59e0b" : "#b91c1c";
      document.getElementById("cResult").innerHTML =
        '<span style="color:' + c + '; font-size:24px;">' + s + ' / 5</span><br><span style="color:' + c + ';">' + st + "</span>" +
        note("القرار النهائي يعتمد على الحكم السريري والأكسجة والأمراض المصاحبة والقدرة على العلاج المنزلي، ولا تُتخذ قرارات الدخول أو الخروج من الدرجة وحدها.") +
        CLINICAL_NOTE;
    };
  };
})();

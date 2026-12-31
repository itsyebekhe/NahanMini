import { connect } from "cloudflare:sockets";

// بخش پیکربندی
const نسخه_فعلی = "0.0.6";
let مسیر_اشتراک = "مسیر-اشتراک";
let وب_سایت_استتار;
let شناسه_تایید;
let آی_پی_های_پروکسی = ["proxyip.cmliussss.net"];
let آدرس_های_تمیز = ["openai.com"];
let نگاشت_گره_ها = [];
let رمز_عبور_مدیریت = "admin123";
let جدول_ساخته_شده = false;
let زمان_آخرین_خواندن_تنظیمات = 0;

let آدرس_گیت_هاب_داشبورد = "https://raw.githubusercontent.com/itsyebekhe/NahanMini/main/src/dash/index.html";
let آدرس_سی_دی_ان_داشبورد = "https://cdn.jsdelivr.net/gh/itsyebekhe/NahanMini@main/src/dash/index.html";
let آدرس_گیت_هاب_ورود = "https://raw.githubusercontent.com/itsyebekhe/NahanMini/main/src/dash/login.html";
let آدرس_سی_دی_ان_ورود = "https://cdn.jsdelivr.net/gh/itsyebekhe/NahanMini@main/src/dash/login.html";

// تفکیک کلمات کلیدی (جهت جلوگیری از شناسایی)
const تفکیک_وی۲ری = ["v2", "ray"];
const تفکیک_کلش = ["cla", "sh"];
const تفکیک_ویلس = ["vl", "ess"];

const وی۲ری = تفکیک_وی۲ری.join("");
const کلش = تفکیک_کلش.join("");
const ویلس = تفکیک_ویلس.join("");

// تبدیل فرمت کلید
const فرمت_کلید = Array.from({ length: 256 }, (_, i) => (i + 256).toString(16).slice(1));

// ورودی وب
export default {
  async fetch(درخواست, env) {
    رمز_عبور_مدیریت = env.ADMIN_PASSWORD ?? رمز_عبور_مدیریت;
    آدرس_گیت_هاب_ورود = env.LOGIN_URL ?? آدرس_گیت_هاب_ورود;
    آدرس_سی_دی_ان_ورود = env.LOGIN_CDN_URL ?? آدرس_سی_دی_ان_ورود;
    آدرس_گیت_هاب_داشبورد = env.DASH_URL ?? آدرس_گیت_هاب_داشبورد;
    آدرس_سی_دی_ان_داشبورد = env.DASH_CDN_URL ?? آدرس_سی_دی_ان_داشبورد;

    if (env.DB && Date.now() - زمان_آخرین_خواندن_تنظیمات > 30000) {
      try {
        if (!جدول_ساخته_شده) { await مقداردهی_پایگاه_داده(env.DB); جدول_ساخته_شده = true; }
        زمان_آخرین_خواندن_تنظیمات = Date.now();
        const رکوردها = await env.DB.prepare("SELECT key, value FROM settings").all();
        if (رکوردها?.results) {
          for (const سطر of رکوردها.results) {
            if (سطر.key === "مسیر_اشتراک") مسیر_اشتراک = سطر.value;
            if (سطر.key === "وب_سایت_استتار") وب_سایت_استتار = سطر.value;
            if (سطر.key === "شناسه_تایید") شناسه_تایید = سطر.value;
            if (سطر.key === "آی_پی_های_پروکسی") آی_پی_های_پروکسی = تفکیک_ارایه(سطر.value);
            if (سطر.key === "آدرس_های_تمیز") آدرس_های_تمیز = تفکیک_ارایه(سطر.value);
            if (سطر.key === "رمز_عبور_مدیریت") رمز_عبور_مدیریت = سطر.value;
            if (سطر.key === "نگاشت_گره_ها") {
              try { نگاشت_گره_ها = JSON.parse(سطر.value); } catch {}
            }
          }
        }
      } catch (خطای_دیتابیس) {
        console.error(`[خطا در ارتباط با دیتابیس D1]: ${خطای_دیتابیس.message}`);
      }
    }

    مسیر_اشتراک = env.SUB_PATH ?? مسیر_اشتراک;
    شناسه_تایید = شناسه_تایید || ایجاد_شناسه();
    وب_سایت_استتار = env.FAKE_WEB ?? وب_سایت_استتار;
    if (env.PROXY_IP) آی_پی_های_پروکسی = تفکیک_ارایه(env.PROXY_IP);
    if (env.CLEAN_IP) آدرس_های_تمیز = تفکیک_ارایه(env.CLEAN_IP);

    const url = new URL(درخواست.url);
    const هدر_ارتقا = درخواست.headers.get("Upgrade");
    const درخواست_وب_سوکت = هدر_ارتقا == "websocket";

    // رمزگشایی مسیر جهت تطابق صحیح کلمات فارسی
    const مسیر_جاری = decodeURIComponent(url.pathname);
    const پیشوند = `/${مسیر_اشتراک}`;

    const تطابق_ورود = مسیر_جاری === `${پیشوند}/login`;
    const تطابق_ای_پی_ای_ورود = مسیر_جاری === `${پیشوند}/api/login`;
    const تطابق_داشبورد = مسیر_جاری === `${پیشوند}/dash`;
    const تطابق_تنظیمات = مسیر_جاری === `${پیشوند}/api/settings`;
    const تطابق_وی۲ری = مسیر_جاری === `${پیشوند}/${وی۲ری}`;
    const تطابق_کلش = مسیر_جاری === `${پیشوند}/${کلش}`;
    const تطابق_جیسان = مسیر_جاری === `${پیشوند}/json`;
    const تطابق_تجمیع = مسیر_جاری === `${پیشوند}/info`;
    const تطابق_اشتراک = مسیر_جاری === پیشوند;
    const مسیر_ریشه = مسیر_جاری === "/" || مسیر_جاری === "";

    if (!درخواست_وب_سوکت) {
      if (مسیر_ریشه) {
        if (وب_سایت_استتار) {
          return await هدایت_به_استتار(درخواست, url);
        }
        // در صورت خالی بودن ریشه به صفحه ورود هدایت می‌شود
        return Response.redirect(`${url.origin}${پیشوند}/login`, 302);
      }

      if (تطابق_ورود) {
        return await بارگذاری_صفحه_ورود();
      }
      else if (تطابق_ای_پی_ای_ورود) {
        return await مدیریت_ورود(درخواست);
      }
      else if (تطابق_داشبورد) {
        if (!(await بررسی_مجوز(درخواست))) {
          return Response.redirect(`${url.origin}${پیشوند}/login`, 302);
        }
        return await بارگذاری_داشبورد();
      }
      else if (تطابق_تنظیمات) {
        if (!(await بررسی_مجوز(درخواست))) {
          return new Response(JSON.stringify({ خطا: "عدم دسترسی" }), {
            status: 401,
            headers: { "Content-Type": "application/json;charset=utf-8" },
          });
        }
        return await مدیریت_تنظیمات(درخواست, env);
      }
      else if (تطابق_وی۲ری) {
        return پیکربندی_وی۲ری(درخواست.headers.get("Host"), url);
      }
      else if (تطابق_کلش) {
        return پیکربندی_کلش(درخواست.headers.get("Host"), url);
      }
      else if (تطابق_جیسان) {
        return پیکربندی_جیسان(درخواست.headers.get("Host"), url);
      }
      else if (تطابق_تجمیع) {
        return اطلاعات_تجمیعی(درخواست.headers.get("Host"));
      }
      else if (تطابق_اشتراک) {
        const عامل_کاربر = (درخواست.headers.get("User-Agent") || "").toLowerCase();
        const سازنده_پیکربندی = {
          [وی۲ری]: پیکربندی_وی۲ری,
          [کلش]: پیکربندی_کلش,
          tips: رابط_راهنما,
        };
        const ابزار = Object.keys(سازنده_پیکربندی).find((ابزار) => عامل_کاربر.includes(ابزار));
        const تولید_پیکربندی = سازنده_پیکربندی[ابزار || "tips"];
        return تولید_پیکربندی(درخواست.headers.get("Host"));
      }

      if (وب_سایت_استتار) {
        return await هدایت_به_استتار(درخواست, url);
      }

      return new Response("Not Found", { status: 404 });
    }

    if (درخواست_وب_سوکت) {
      if (مسیر_جاری !== پیشوند) return new Response("Not Found", { status: 404 });
      const پروکسی_سفارشی = url.searchParams.get("proxyip");
      return await ارتقا_به_وب_سوکت(پروکسی_سفارشی);
    }
  },
};

// معماری اصلی اسکریپت
async function ارتقا_به_وب_سوکت(پروکسی_سفارشی) {
  const [کلاینت, رابط_وب_سوکت] = Object.values(new WebSocketPair());
  رابط_وب_سوکت.accept();
  رابط_وب_سوکت.binaryType = "arraybuffer";
  رابط_وب_سوکت.send(new Uint8Array([0, 0]));
  راه‌اندازی_خط_لوله(رابط_وب_سوکت, پروکسی_سفارشی);
  return new Response(null, { status: 101, webSocket: کلاینت });
}

async function راه‌اندازی_خط_لوله(رابط_وب_سوکت, پروکسی_سفارشی) {
  let رابط_تی‌سی‌پی;
  let داده_اولیه = true;
  let صف_پردازش = Promise.resolve();
  let داده_انتقالی;

  رابط_وب_سوکت.addEventListener("message", (event) => {
    صف_پردازش = صف_پردازش.then(async () => {
      if (داده_اولیه) {
        داده_اولیه = false;
        await تجزیه_هدر_ویلس(event.data);
      } else {
        await داده_انتقالی.write(event.data);
      }
    });
  });

  async function تجزیه_هدر_ویلس(داده_ویلس) {
    if (بررسی_کلید_ویلس(new Uint8Array(داده_ویلس.slice(1, 17))) !== شناسه_تایید) {
      return;
    }

    const موقعیت_داده = new Uint8Array(داده_ویلس)[17];
    const شاخص_پورت = 18 + موقعیت_داده + 1;
    const بافر_پورت = داده_ویلس.slice(شاخص_پورت, شاخص_پورت + 2);
    const پورت_مقصد = new DataView(بافر_پورت).getUint16(0);

    const شاخص_آدرس = شاخص_پورت + 2;
    const بافر_آدرس = new Uint8Array(داده_ویلس.slice(شاخص_آدرس, شاخص_آدرس + 1));
    const نوع_آدرس = بافر_آدرس[0];

    let طول_آدرس = 0;
    let آدرس_مقصد = "";
    let شاخص_اطلاعات_آدرس = شاخص_آدرس + 1;

    switch (نوع_آدرس) {
      case 1:
        طول_آدرس = 4;
        آدرس_مقصد = new Uint8Array(داده_ویلس.slice(شاخص_اطلاعات_آدرس, شاخص_اطلاعات_آدرس + طول_آدرس)).join(".");
        break;
      case 2:
        طول_آدرس = new Uint8Array(داده_ویلس.slice(شاخص_اطلاعات_آدرس, شاخص_اطلاعات_آدرس + 1))[0];
        شاخص_اطلاعات_آدرس += 1;
        آدرس_مقصد = new TextDecoder().decode(داده_ویلس.slice(شاخص_اطلاعات_آدرس, شاخص_اطلاعات_آدرس + طول_آدرس));
        break;
      case 3:
        طول_آدرس = 16;
        const dataView = new DataView(داده_ویلس.slice(شاخص_اطلاعات_آدرس, شاخص_اطلاعات_آدرس + طول_آدرس));
        const ipv6 = [];
        for (let i = 0; i < 8; i++) {
          ipv6.push(dataView.getUint16(i * 2).toString(16));
        }
        آدرس_مقصد = ipv6.join(":");
        break;
      default:
        return;
    }

    const نوشتن_داده_اولیه = داده_ویلس.slice(شاخص_اطلاعات_آدرس + طول_آدرس);

     try {
      رابط_تی‌سی‌پی = connect({ hostname: آدرس_مقصد, port: پورت_مقصد });
      await رابط_تی‌سی‌پی.opened;
    } catch {
      const پروکسی_انتخابی = پروکسی_سفارشی || آی_پی_های_پروکسی[Math.floor(Math.random() * آی_پی_های_پروکسی.length)] || "proxyip.cmliussss.net";
      const [آدرس_آی_پی_پروکسی, پورت_آی_پی_پروکسی = پورت_مقصد] = پروکسی_انتخابی.split(":");
      رابط_تی‌سی‌پی = connect({ hostname: آدرس_آی_پی_پروکسی, port: Number(پورت_آی_پی_پروکسی) });
      await رابط_تی‌سی‌پی.opened;
    }

    ایجاد_خط_انتقال(نوشتن_داده_اولیه);
  }

  function بررسی_کلید_ویلس(arr, offset = 0) {
    const uuid = (فرمت_کلید[arr[offset + 0]] + فرمت_کلید[arr[offset + 1]] + فرمت_کلید[arr[offset + 2]] + فرمت_کلید[arr[offset + 3]] + "-" + فرمت_کلید[arr[offset + 4]] + فرمت_کلید[arr[offset + 5]] + "-" + فرمت_کلید[arr[offset + 6]] + فرمت_کلید[arr[offset + 7]] + "-" + فرمت_کلید[arr[offset + 8]] + فرمت_کلید[arr[offset + 9]] + "-" + فرمت_کلید[arr[offset + 10]] + فرمت_کلید[arr[offset + 11]] + فرمت_کلید[arr[offset + 12]] + فرمت_کلید[arr[offset + 13]] + فرمت_کلید[arr[offset + 14]] + فرمت_کلید[arr[offset + 15]]).toLowerCase();
    return uuid;
  }

  async function ایجاد_خط_انتقال(نوشتن_داده_اولیه) {
    داده_انتقالی = رابط_تی‌سی‌پی.writable.getWriter();

    if (نوشتن_داده_اولیه?.byteLength > 0) {
      await داده_انتقالی.write(نوشتن_داده_اولیه);
    }

    رابط_تی‌سی‌پی.readable.pipeTo(
      new WritableStream({
        write(chunk) {
          try { رابط_وب_سوکت.send(chunk); } catch {}
        },
      })
    ).catch(() => { try { رابط_وب_سوکت.close(); } catch {} });
  }
}

// تابع ایجاد UUID
function ایجاد_شناسه() {
  const بیست_کاراکتر = Array.from(new TextEncoder().encode(`${مسیر_اشتراک}:${رمز_عبور_مدیریت}`))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 20)
    .padEnd(20, "0");

  const هشت_کاراکتر_اول = بیست_کاراکتر.slice(0, 8);
  const دوازده_کاراکتر_آخر = بیست_کاراکتر.slice(-12);

  return `${هشت_کاراکتر_اول}-0000-4000-8000-${دوازده_کاراکتر_آخر}`;
}

// صفحه اشتراک
async function رابط_راهنما() {
  const صفحه_راهنما = `
<title>اشتراک-${مسیر_اشتراک}</title>
<style>
  body {
    font-size: 25px;
    text-align: center;
    margin: 0;
    padding: 0;
    height: 100vh;
    width: 100vw;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    overflow: hidden;
    direction: rtl;
    font-family: sans-serif;
  }
</style>
<strong>لطفاً لینک را در ${کلش} یا ${وی۲ری} وارد کنید</strong>
`;

  return new Response(صفحه_راهنما, {
    status: 200,
    headers: { "Content-Type": "text/html;charset=utf-8" },
  });
}

function ساخت_لیست_گره_ها(hostName) {
  if (Array.isArray(نگاشت_گره_ها) && نگاشت_گره_ها.length > 0) {
    return نگاشت_گره_ها;
  }
  const پایه = hostName.endsWith('.pages.dev') ? آدرس_های_تمیز : [hostName, ...آدرس_های_تمیز];
  return [...new Set(پایه)].map((آدرس, ایندکس) => ({
    cleanIp: آدرس,
    proxyIp: آی_پی_های_پروکسی[ایندکس % آی_پی_های_پروکسی.length] || "",
    group: "پیش‌فرض",
    name: `نود-${ایندکس + 1}`,
  }));
}

const CS_DEFAULT_STR = "TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256:TLS_AES_128_GCM_SHA256:TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384:TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384:TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256:TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256:TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256:TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256";
const FM_DEFAULT_STR = '{"tcp":[{"type":"fragment","settings":{"packets":"tlshello","lengths":["0","104","1"],"delays":["0"],"maxSplit":"0"}},{"type":"fragment","settings":{"packets":"1-1","lengths":["114","1"],"delays":["1"],"maxSplit":"11"}}]}';
const ECH_DEFAULT_SERVER = "cloudflare-ech.com+udp://1.1.1.1";

function پیکربندی_وی۲ری(hostName, url = new URL(`https://${hostName}`)) {
  const گره_ها = ساخت_لیست_گره_ها(hostName);
  const با_فرگمنت = url.searchParams.get("fragment") === "1";
  const با_ای‌سی‌اچ = url.searchParams.get("ech") === "1";
  const اثر_انگشت = url.searchParams.get("fp") || "chrome";
  const cs_val = url.searchParams.get("cs") || CS_DEFAULT_STR;

  const پیکربندی_ها = گره_ها.map((نود) => {
    const مسیر_پروکسی = نود.proxyIp ? `/${encodeURI(مسیر_اشتراک)}?proxyip=${encodeURIComponent(نود.proxyIp)}` : `/${encodeURI(مسیر_اشتراک)}`;
    let برچسب = `[${نود.group || "عمومی"}] ${نود.name || نود.cleanIp}`;
    if (با_فرگمنت) برچسب += " [Frag]";
    if (با_ای‌سی‌اچ) برچسب += " [ECH]";

    let پارامترها = `encryption=none&security=tls&sni=${hostName}&fp=${اثر_انگشت}&type=ws&host=${hostName}&path=${encodeURIComponent(مسیر_پروکسی)}`;

    if (با_فرگمنت) {
      پارامترها += `&cs=${encodeURIComponent(cs_val)}&fm=${encodeURIComponent(FM_DEFAULT_STR)}`;
    }
    if (با_ای‌سی‌اچ) {
      پارامترها += `&ech=${encodeURIComponent(ECH_DEFAULT_SERVER)}`;
    }

    return `${ویلس}://${شناسه_تایید}@${نود.cleanIp}:443?${پارامترها}#${encodeURIComponent(برچسب)}`;
  });

  return new Response(پیکربندی_ها.join("\n"));
}

function پیکربندی_جیسان(hostName, url = new URL(`https://${hostName}`)) {
  const گره_ها = ساخت_لیست_گره_ها(hostName);
  const با_فرگمنت = url.searchParams.get("fragment") !== "0";
  const با_ای‌سی‌اچ = url.searchParams.get("ech") === "1";
  const دور_زدن_ایران = url.searchParams.get("bypass_ir") !== "0";
  const مسدودسازی_تبلیغات = url.searchParams.get("block_ads") === "1";
  const اثر_انگشت = url.searchParams.get("fp") || "chrome";
  const cs_val = url.searchParams.get("cs") || CS_DEFAULT_STR;

  let finalmaskObj;
  try { finalmaskObj = JSON.parse(FM_DEFAULT_STR); } catch { finalmaskObj = {}; }

  // ساخت قوانین هوشمند روتینگ (Bypass IR / AdBlock)
  const قوانین_روتینگ = [];

  if (مسدودسازی_تبلیغات) {
    قوانین_روتینگ.push({
      type: "field",
      domain: ["geosite:category-ads-all"],
      outboundTag: "block"
    });
  }

  if (دور_زدن_ایران) {
    قوانین_روتینگ.push(
      { type: "field", ip: ["geoip:private", "geoip:ir"], outboundTag: "direct" },
      { type: "field", domain: ["geosite:private", "geosite:category-ir", "regexp:.*\\.ir$"], outboundTag: "direct" }
    );
  }

  // ترافیک پیش‌فرض از پروکسی عبور کند
  قوانین_روتینگ.push({
    type: "field",
    network: "tcp,udp",
    outboundTag: "proxy"
  });

  const سرورهای_دی‌ان‌اس = ["https://cloudflare-dns.com/dns-query"];
  if (دور_زدن_ایران) {
    سرورهای_دی‌ان‌اس.push({
      address: "223.5.5.5",
      domains: ["geosite:category-ir", "domain:ir"],
      skipFallback: true,
      tag: "ir-dns"
    });
  }

  const لیست_جیسان = گره_ها.map((نود) => {
    const مسیر_پروکسی = نود.proxyIp ? `/${encodeURI(مسیر_اشتراک)}?proxyip=${encodeURIComponent(نود.proxyIp)}` : `/${encodeURI(مسیر_اشتراک)}`;
    let برچسب = `[${نود.group || "عمومی"}] ${نود.name || نود.cleanIp}`;
    if (دور_زدن_ایران) برچسب += " [IR-Direct]";
    if (مسدودسازی_تبلیغات) برچسب += " [AdBlock]";

    const tlsSettings = {
      allowInsecure: false,
      alpn: ["http/1.1"],
      fingerprint: اثر_انگشت,
      serverName: hostName,
      cipherSuites: cs_val
    };

    if (با_ای‌سی‌اچ) {
      tlsSettings.echConfigList = ECH_DEFAULT_SERVER;
    }

    const streamSettings = {
      network: "ws",
      security: "tls",
      tlsSettings: tlsSettings,
      wsSettings: {
        host: hostName,
        path: مسیر_پروکسی
      },
      sockopt: {
        domainStrategy: "UseIP"
      }
    };

    if (با_فرگمنت) {
      streamSettings.finalmask = finalmaskObj;
    }

    return {
      remarks: برچسب,
      dns: {
        hosts: {
          "one.one.one.one": ["1.1.1.1", "1.0.0.1"],
          "dns.google": ["8.8.8.8", "8.8.4.4"]
        },
        servers: سرورهای_دی‌ان‌اس
      },
      inbounds: [
        { listen: "127.0.0.1", port: 10808, protocol: "socks", settings: { auth: "noauth", udp: true } },
        { listen: "127.0.0.1", port: 10809, protocol: "http" }
      ],
      log: { loglevel: "warning" },
      outbounds: [
        {
          protocol: "vless",
          settings: {
            address: نود.cleanIp,
            encryption: "none",
            id: شناسه_تایید,
            port: 443
          },
          streamSettings: streamSettings,
          tag: "proxy"
        },
        { protocol: "freedom", tag: "direct" },
        { protocol: "blackhole", tag: "block" }
      ],
      routing: {
        domainStrategy: "IPIfNonMatch",
        rules: قوانین_روتینگ
      }
    };
  });

  return new Response(JSON.stringify(لیست_جیسان, null, 2), {
    headers: { "Content-Type": "application/json;charset=utf-8" }
  });
}

function پیکربندی_کلش(hostName, url = new URL(`https://${hostName}`)) {
  const گره_ها = ساخت_لیست_گره_ها(hostName);
  const با_فرگمنت = url.searchParams.get("fragment") === "1";
  const با_ای‌سی‌اچ = url.searchParams.get("ech") === "1";
  const اثر_انگشت = url.searchParams.get("fp") || "chrome";
  const دسته_بندی_ها = {};

  const بخش_پروکسی_ها = گره_ها.map((نود) => {
    const گروه = نود.group || "عمومی";
    let نام_نود = `[${گروه}] ${نود.name || نود.cleanIp}`;
    if (با_فرگمنت) نام_نود += " [Frag]";
    if (با_ای‌سی‌اچ) نام_نود += " [ECH]";

    if (!دسته_بندی_ها[گروه]) دسته_بندی_ها[گروه] = [];
    دسته_بندی_ها[گروه].push(نام_نود);

    const مسیر_پروکسی = نود.proxyIp ? `/${encodeURI(مسیر_اشتراک)}?proxyip=${encodeURIComponent(نود.proxyIp)}` : `/${encodeURI(مسیر_اشتراک)}`;

    let تنظیمات_اضافی = `client-fingerprint: ${اثر_انگشت}`;
    if (با_ای‌سی‌اچ) تنظیمات_اضافی += `\n  ech: true`;
    if (با_فرگمنت) {
      تنظیمات_اضافی += `\n  smux:\n    enabled: true\n  packet-encoding: xudp`;
    }

    return `
- name: "${نام_نود}"
  type: ${ویلس}
  server: ${نود.cleanIp}
  port: 443
  uuid: ${شناسه_تایید}
  udp: true
  tls: true
  sni: ${hostName}
  network: ws
  ${تنظیمات_اضافی}
  ws-opts:
    path: "${مسیر_پروکسی}"
    headers:
      Host: ${hostName}
      User-Agent: Chrome`;
  }).join("\n");

  const تمام_گره_ها = گره_ها.map(ن => `    - "[${ن.group || "عمومی"}] ${ن.name || ن.cleanIp}"`).join("\n");

  const گروه_های_فرعی = Object.keys(دسته_بندی_ها).map(گروه => `
- name: "دسته: ${گروه}"
  type: select
  proxies:
${دسته_بندی_ها[گروه].map(n => `    - "${n}"`).join("\n")}`).join("\n");

  const محتوای_پیکربندی = `
proxies:
${بخش_پروکسی_ها}

proxy-groups:
- name: "انتخاب نود"
  type: select
  proxies:
${تمام_گره_ها}
${گروه_های_فرعی}

rules:
  - GEOSITE,cn,DIRECT
  - GEOIP,CN,DIRECT,no-resolve
  - MATCH,"انتخاب نود"
`;

  return new Response(محتوای_پیکربندی);
}

function اطلاعات_تجمیعی(hostName) {
  const آدرس_پایه = `https://${hostName}/${encodeURI(مسیر_اشتراک)}`;
  const داده_تجمیعی = {
    وضعیت: "فعال",
    میزبان: hostName,
    شناسه: شناسه_تایید,
    آدرس_های_تمیز: آدرس_های_تمیز,
    آی_پی_های_پروکسی: آی_پی_های_پروکسی,
    اشتراک: {
      وی۲ری: `${آدرس_پایه}/${وی۲ری}`,
      کلش: `${آدرس_پایه}/${کلش}`,
      عمومی: آدرس_پایه,
      داشبورد: `${آدرس_پایه}/dash`,
    },
  };

  return new Response(JSON.stringify(داده_تجمیعی, null, 2), {
    headers: { "Content-Type": "application/json;charset=utf-8" },
  });
}

// بارگذاری داشبورد از گیت‌هاب و مدیریت تنظیمات
async function بارگذاری_داشبورد() {
  const منابع = [آدرس_گیت_هاب_داشبورد, آدرس_سی_دی_ان_داشبورد];

  for (const منبع of منابع) {
    if (!منبع) continue;
    try {
      const پاسخ = await fetch(منبع);
      if (پاسخ.ok) {
        const html = await پاسخ.text();
        return new Response(html, {
          status: 200,
          headers: { "Content-Type": "text/html;charset=utf-8" },
        });
      }
    } catch (خطا) {
      console.error(`[خطا در دریافت داشبورد از ${منبع}]: ${خطا.message}`);
    }
  }

  return new Response("Failed to load dashboard from GitHub or jsDelivr.", {
    status: 502,
    headers: { "Content-Type": "text/plain;charset=utf-8" },
  });
}

async function مدیریت_تنظیمات(درخواست, env) {
  const host = درخواست.headers.get("Host");
  const آدرس_پایه = `https://${host}/${encodeURI(مسیر_اشتراک)}`;

  if (درخواست.method === "GET") {
    const داده = {
      نسخه: نسخه_فعلی,
      مسیر_اشتراک,
      وب_سایت_استتار: وب_سایت_استتار || "",
      شناسه_تایید,
      آی_پی_های_پروکسی,
      آدرس_های_تمیز,
      نگاشت_گره_ها,
      رمز_پیش_فرض: رمز_عبور_مدیریت === "admin123",
      لینک_های_اشتراک: {
        وی۲ری: `${آدرس_پایه}/${وی۲ری}`,
        کلش: `${آدرس_پایه}/${کلش}`,
        جیسان: `${آدرس_پایه}/json`,
        عمومی: آدرس_پایه,
        اطلاعات: `${آدرس_پایه}/info`,
      },
    };
    return new Response(JSON.stringify(داده), {
      headers: { "Content-Type": "application/json;charset=utf-8" },
    });
  }

  if (درخواست.method === "POST") {
    try {
      const ورودی = await درخواست.json();

      if (ورودی.مسیر_اشتراک) مسیر_اشتراک = ورودی.مسیر_اشتراک;
      if (ورودی.وب_سایت_استتار !== undefined) وب_سایت_استتار = ورودی.وب_سایت_استتار;
      if (ورودی.شناسه_تایید) شناسه_تایید = ورودی.شناسه_تایید;
      if (ورودی.آی_پی_های_پروکسی) آی_پی_های_پروکسی = تفکیک_ارایه(ورودی.آی_پی_های_پروکسی);
      if (ورودی.آدرس_های_تمیز) آدرس_های_تمیز = تفکیک_ارایه(ورودی.آدرس_های_تمیز);
      if (Array.isArray(ورودی.نگاشت_گره_ها)) نگاشت_گره_ها = ورودی.نگاشت_گره_ها;
      if (ورودی.رمز_عبور_جدید && ورودی.رمز_عبور_جدید.trim() !== "") {
        رمز_عبور_مدیریت = ورودی.رمز_عبور_جدید.trim();
      }

      if (env.DB) {
        await env.DB.batch([
          env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").bind("مسیر_اشتراک", مسیر_اشتراک),
          env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").bind("وب_سایت_استتار", وب_سایت_استتار),
          env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").bind("شناسه_تایید", شناسه_تایید),
          env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").bind("آی_پی_های_پروکسی", آی_پی_های_پروکسی.join("\n")),
          env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").bind("آدرس_های_تمیز", آدرس_های_تمیز.join("\n")),
          env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").bind("نگاشت_گره_ها", JSON.stringify(نگاشت_گره_ها)),
          env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").bind("رمز_عبور_مدیریت", رمز_عبور_مدیریت),
        ]);
      }

      return new Response(JSON.stringify({ موفقیت: true }), {
        headers: { "Content-Type": "application/json;charset=utf-8" },
      });
    } catch {
      return new Response(JSON.stringify({ موفقیت: false, پیام: "خطا در پردازش اطلاعات" }), {
        status: 400,
        headers: { "Content-Type": "application/json;charset=utf-8" },
      });
    }
  }

  return new Response(null, { status: 405 });
}

// بارگذاری صفحه ورود از گیت‌هاب یا jsDelivr
async function بارگذاری_صفحه_ورود() {
  const منابع = [آدرس_گیت_هاب_ورود, آدرس_سی_دی_ان_ورود];
  for (const منبع of منابع) {
    if (!منبع) continue;
    try {
      const پاسخ = await fetch(منبع);
      if (پاسخ.ok) {
        const html = await پاسخ.text();
        return new Response(html, {
          status: 200,
          headers: { "Content-Type": "text/html;charset=utf-8" },
        });
      }
    } catch (خطا) {
      console.error(`[خطا در دریافت صفحه ورود از ${منبع}]: ${خطا.message}`);
    }
  }
  return new Response("Failed to load login page from GitHub or jsDelivr.", {
    status: 502,
    headers: { "Content-Type": "text/plain;charset=utf-8" },
  });
}

// پردازش درخواست ورود و احراز هویت
const تلاش_های_ورود = new Map();
async function ساخت_توکن() {
  const داده = new TextEncoder().encode(`${رمز_عبور_مدیریت}:${مسیر_اشتراک}:nahanmini`);
  const هش = await crypto.subtle.digest("SHA-256", داده);
  return [...new Uint8Array(هش)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function مدیریت_ورود(درخواست) {
  if (درخواست.method !== "POST") return new Response(null, { status: 405 });
  const آی_پی = درخواست.headers.get("CF-Connecting-IP") || "unknown";
  const حالا = Date.now();
  const رکورد = تلاش_های_ورود.get(آی_پی) || { count: 0, until: 0 };
  if (رکورد.until > حالا) {
    return new Response(JSON.stringify({ موفقیت: false, پیام: "تلاش‌های زیادی انجام شده؛ کمی بعد دوباره امتحان کنید" }), { status: 429, headers: { "Content-Type": "application/json;charset=utf-8" } });
  }
  try {
    const { password } = await درخواست.json();
    if (password === رمز_عبور_مدیریت) {
      تلاش_های_ورود.delete(آی_پی);
      const توکن = await ساخت_توکن();
      return new Response(JSON.stringify({ موفقیت: true, توکن }), {
        headers: {
          "Content-Type": "application/json;charset=utf-8",
          "Set-Cookie": `admin_token=${توکن}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=86400`,
        },
      });
    }
    رکورد.count++;
    if (رکورد.count >= 10) { رکورد.until = حالا + 5 * 60 * 1000; رکورد.count = 0; }
    تلاش_های_ورود.set(آی_پی, رکورد);
    return new Response(JSON.stringify({ موفقیت: false, پیام: "رمز عبور نادرست است" }), { status: 401, headers: { "Content-Type": "application/json;charset=utf-8" } });
  } catch {
    return new Response(JSON.stringify({ موفقیت: false, پیام: "درخواست نامعتبر است" }), { status: 400, headers: { "Content-Type": "application/json;charset=utf-8" } });
  }
}

async function بررسی_مجوز(درخواست) {
  const توکن_صحیح = await ساخت_توکن();
  const هدر_احراز = درخواست.headers.get("Authorization");
  if (هدر_احراز === `Bearer ${توکن_صحیح}`) return true;
  const کوکی = درخواست.headers.get("Cookie") || "";
  return کوکی.split(";").some((c) => c.trim() === `admin_token=${توکن_صحیح}`);
}

// پروکسی وب‌سایت استتار
async function هدایت_به_استتار(درخواست, url) {
  try {
    const مبدا = وب_سایت_استتار.startsWith('http://') || وب_سایت_استتار.startsWith('https://')
      ? وب_سایت_استتار
      : `https://${وب_سایت_استتار}`;

    const آدرس_هدف = new URL(مبدا);
    آدرس_هدف.pathname = url.pathname;
    آدرس_هدف.search = url.search;

    const درخواست_پروکسی = new Request(آدرس_هدف.toString(), {
      method: درخواست.method,
      headers: درخواست.headers,
      body: درخواست.body,
    });

    return await fetch(درخواست_پروکسی);
  } catch {
    return new Response("Not Found", { status: 404 });
  }
}

// مقداردهی اولیه جدول تنظیمات در دیتابیس D1
async function مقداردهی_پایگاه_داده(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )
  `).run();
}

// تفکیک ورودی رشته‌ای یا آرایه‌ای به لیست تمیز
function تفکیک_ارایه(ورودی) {
  if (Array.isArray(ورودی)) return ورودی;
  if (typeof ورودی === "string") {
    return ورودی.split(/[\r\n,]+/).map((item) => item.trim()).filter(Boolean);
  }
  return [];
}
// Netlify Function - تجلب تعليقات البث الحقيقية من يوتيوب بدون أي API Key
// تعمل بنفس طريقة pytchat - تسحب البيانات مباشرة من يوتيوب

const VIDEO_ID = "6_9ZiuONXt0";

exports.handler = async function (event, context) {
  try {
    // جلب صفحة يوتيوب مباشرةً كما يفعل أي متصفح
    const pageRes = await fetch(`https://www.youtube.com/watch?v=${VIDEO_ID}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
        "Accept-Language": "ar,en;q=0.9",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    const html = await pageRes.text();

    // استخراج ytInitialData - البيانات الداخلية ليوتيوب
    const startTag = "var ytInitialData = ";
    const startIdx = html.indexOf(startTag);

    if (startIdx === -1) {
      return respond([], "البث غير نشط أو الفيديو غير متاح");
    }

    // تحليل JSON بشكل آمن
    const jsonStart = startIdx + startTag.length;
    let depth = 0, jsonEnd = jsonStart;
    for (let i = jsonStart; i < html.length; i++) {
      if (html[i] === "{") depth++;
      else if (html[i] === "}") { depth--; if (depth === 0) { jsonEnd = i + 1; break; } }
    }

    const ytData = JSON.parse(html.slice(jsonStart, jsonEnd));

    // الوصول لتعليقات البث المباشر
    const items = ytData
      ?.contents
      ?.twoColumnWatchNextResults
      ?.conversationBar
      ?.liveChatRenderer
      ?.contents
      ?.liveChatItemListRenderer
      ?.items || [];

    const messages = [];
    for (const item of items) {
      const r = item.liveChatTextMessageRenderer;
      if (!r) continue;
      const author = r.authorName?.simpleText?.trim() || "مجهول";
      const message = (r.message?.runs || []).map(x => x.text || "").join("").trim();
      if (message) messages.push({ author, message });
    }

    return respond(messages, messages.length === 0 ? "البث غير نشط حالياً أو لا توجد تعليقات" : null);

  } catch (err) {
    return respond([], "خطأ: " + err.message);
  }
};

function respond(messages, info) {
  return {
    statusCode: 200,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
    body: JSON.stringify({ messages, info }),
  };
}

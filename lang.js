/* Matnlar: narx yoki yozuvni o'zgartirish uchun shu faylni tahrirlang */
window.NGL = {
  price: {standart: '12 000', vip: '16 000', kabina: '14 000'},
  uz: {sum: "so'm", narx: 'Narxlar', aloqa: 'Aloqa', h1: "Namangandagi ikkita o'yin klubi", lede: "Binoni bosing: tomi ochiladi, zallarni ichidan ko'rasiz.", in: "Ichini ko'rish",
    standart: 'Standart', zal: 'Standart zal', vip: 'VIP Online', kabina: '5×5 kabina', bar: 'Bar',
    standartT: "Umumiy zaldagi kuchli o'yin kompyuteri, qulay kreslo va tezkor internet.", vipT: 'Alohida zaldagi kengaytirilgan VIP stansiya.', kabinaT: "Jamoangiz bilan 5 ga 5 o'ynash uchun alohida xona.", barT: 'Ichimlik va yengil taomlar',
    tg: 'Telegramda yozish', street: "Ko'chaga qaytish", hall: 'Maketga qaytish', note: "3D tasvir. Haqiqiy zal farq qilishi mumkin", near: 'Qaysi filial sizga yaqin?',
    b0: 'Yangi bozor', b1: 'Chorsu', b0n: 'Yangi bozor filiali', b1n: 'Chorsu filiali', a0: "Namangan shahri, Yangi bozor, “Tasniym” kafesi ro'parasida", a1: "Aniq manzilni telefon orqali so'rang", no3d: "Bu qurilmada 3D ko'rinish ochilmadi. Narx va telefonlar pastda."},
  ru: {sum: 'сум', narx: 'Цены', aloqa: 'Контакты', h1: 'Два игровых клуба в Намангане', lede: 'Нажмите на здание: крыша откроется, и вы увидите залы изнутри.', in: 'Посмотреть внутри',
    standart: 'Стандарт', zal: 'Стандартный зал', vip: 'VIP Online', kabina: 'Кабина 5×5', bar: 'Бар',
    standartT: 'Мощный игровой ПК в общем зале, удобное кресло и быстрый интернет.', vipT: 'Расширенная VIP-станция в отдельном зале.', kabinaT: 'Отдельная комната, чтобы играть командой 5 на 5.', barT: 'Напитки и закуски',
    tg: 'Написать в Telegram', street: 'Вернуться на улицу', hall: 'Вернуться к макету', note: '3D-изображение. Реальный зал может отличаться', near: 'Какой филиал вам ближе?',
    b0: 'Янги бозор', b1: 'Чорсу', b0n: 'Филиал Янги бозор', b1n: 'Филиал Чорсу', a0: 'г. Наманган, Янги бозор, напротив кафе «Тасним»', a1: 'Точный адрес уточните по телефону', no3d: 'На этом устройстве 3D не открылось. Цены и телефоны ниже.'},
  en: {sum: 'UZS', narx: 'Prices', aloqa: 'Contact', h1: 'Two gaming clubs in Namangan', lede: 'Tap a building: the roof lifts off and you can step inside.', in: 'Look inside',
    standart: 'Standard', zal: 'Standard hall', vip: 'VIP Online', kabina: '5×5 cabin', bar: 'Bar',
    standartT: 'A powerful gaming PC in the main hall, a comfortable chair and fast internet.', vipT: 'An upgraded VIP station in a separate hall.', kabinaT: 'A private room for playing 5 on 5 with your team.', barT: 'Drinks and snacks',
    tg: 'Message on Telegram', street: 'Back to the street', hall: 'Back to the model', note: '3D illustration. The real hall may differ', near: 'Which branch is closer to you?',
    b0: 'Yangi bozor', b1: 'Chorsu', b0n: 'Yangi bozor branch', b1n: 'Chorsu branch', a0: 'Yangi bozor, opposite “Tasniym” café, Namangan', a1: 'Call us for the exact address', no3d: '3D could not open on this device. Prices and phone numbers are below.'},
};
{
  const L = window.NGL; let cur = 'uz'; try { const s = localStorage.getItem('ncg-lang'); if (L[s] && s !== 'price') cur = s; } catch (e) {}
  window.tr = k => L[cur][k] ?? k;
  const apply = () => { document.documentElement.lang = cur;
    document.querySelectorAll('[data-t]').forEach(e => e.textContent = tr(e.dataset.t));
    document.querySelectorAll('[data-p]').forEach(e => e.textContent = L.price[e.dataset.p]);
    document.querySelectorAll('[data-l]').forEach(e => e.setAttribute('aria-pressed', e.dataset.l === cur));
    dispatchEvent(new Event('ng-lang')); };
  document.querySelectorAll('[data-l]').forEach(e => e.onclick = () => { cur = e.dataset.l; try { localStorage.setItem('ncg-lang', cur); } catch (x) {} apply(); });
  apply();
}

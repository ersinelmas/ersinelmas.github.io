# ersinelmas.com

Ersin Elmas'ın kişisel portfolyo sitesi. Özgeçmiş, projeler ve iletişim bilgilerini içerir.

Canlı site: https://ersinelmas.com

## Teknoloji yığını

Derleme aracı gerektirmeyen, sade bir statik site:

- Düz HTML5 / CSS3 / vanilla JavaScript (ES modülleri)
- İçerik `data/i18n.json` üzerinden Türkçe ve İngilizce olarak yönetiliyor
- GitHub Pages ile doğrudan yayınlanıyor

## Yerel geliştirme

Herhangi bir statik dosya sunucusu ile çalıştırılabilir:

```bash
npx serve .
```

`data/i18n.json` dosyası `fetch` ile okunduğu için `index.html` dosyasını doğrudan `file://` protokolüyle açmak CORS nedeniyle çalışmaz. Bir yerel HTTP sunucusu üzerinden açılması gerekir.

## Lisans

[MIT](LICENSE)

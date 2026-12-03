# Reelwind

Instagram'ın web sürümünde eksik olan video kontrollerini ekleyen bir Chrome eklentisi: saniye çubuğu, ileri/geri sarma, **%300'e kadar** ses, sessiz ve oynatma hızı. Reels, story ve gönderi videolarında çalışır, ayarlarını tarayıcı kapanıp açılsa bile hatırlar.

[English](README.md)

## Özellikler

- **Saniye çubuğu:** geçen süre ve toplam süreyle reels veya story'nin istediğin yerine git
- **Geri / ileri sarma:** 2, 5 veya 10 saniye
- **%300'e kadar ses** (Web Audio API) ve sessiz
- **Oynatma hızı:** 0.5x – 2x
- **Ayarları hatırlar:** ses, sessiz ve hız her videoda ve tarayıcı yeniden açıldığında korunur
- **Klavye kısayolları:** Instagram'ın ok tuşlarıyla çakışmaz
- Ayar penceresi: varsayılan ses, en yüksek ses, sarma adımı, çubuk konumu (videonun altı / üstü)
- Açık / koyu tema, takip yok, hiçbir yere veri gönderilmez

## Kısayollar

| Tuşlar | İşlem |
| --- | --- |
| `Shift` + `←` / `→` | Geri / ileri sar |
| `Shift` + `↑` / `↓` | Sesi %10 aç / kıs |
| `Shift` + `M` | Sessiz / sesi aç |
| `Shift` + `K` | Oynat / durdur |
| `Shift` + `.` | Hızı değiştir |
| Çubuğun üstünde fare tekerleği | Ses |

## Kurulum

Eklenti henüz Chrome Web Mağazası'nda yok. Kurmak için:

1. [Son sürümden](https://github.com/ferhatcklt/reelwind/releases/latest) `reelwind-x.y.z.zip` dosyasını indirip aç (ya da bu repoyu klonla).
2. `chrome://extensions` sayfasını aç ve **Geliştirici modu**nu aç.
3. **Paketlenmemiş öğe yükle**'ye tıkla ve `reelwind` klasörünü seç.
4. [instagram.com](https://www.instagram.com)'u aç ve bir video oynat.

Diğer Chromium tarayıcılarında da çalışır (Brave, Edge, Vivaldi, Arc).

## Nasıl çalışıyor

Ayrıntılı teknik açıklama [İngilizce README](README.md#how-it-works)'de. Kısaca:

- **Çubuğa tıklamak story'yi geçirmez:** çubuk Instagram'ın React ağacının dışında, `document.body`'ye eklenmiş tek bir sabit öğe. Çubukta başlayan olaylar `window` üzerinde yakalanıp durduruluyor.
- **%100 üstü ses:** video Web Audio API'den geçiriliyor (`MediaElementAudioSourceNode → GainNode`). Sadece Instagram'ın kullandığı `blob:` videolarda çalışır.
- **Otomatik oynatma kuralları:** Chrome sayfayla etkileşim olmadan sesi açtırmaz. Bu yüzden kayıtlı ses ayarı ilk tıklamada uygulanıyor, Instagram'ın kendiliğinden sessize alması da ayarını ezmiyor.

## Gizlilik

Eklenti sadece `www.instagram.com`'da çalışır, hiçbir yere veri göndermez, ayarlarını sadece tarayıcında (`chrome.storage.local`) saklar. Ayrıntılar: [gizlilik politikası](PRIVACY.md).

## Not

Bu bağımsız bir projedir; Instagram veya Meta ile bir bağlantısı yoktur, onlar tarafından onaylanmamıştır.

## Lisans

[MIT](LICENSE)

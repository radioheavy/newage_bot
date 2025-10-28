# NewAge Bot

Kurumsal ölçekte, yüksek performanslı ve ölçeklenebilir Telegram botu. TypeScript ve Telegraf framework'ü ile geliştirilmiştir.

## 🚀 Özellikler

- ✅ **Yüksek Performans**: Asenkron işlemler ve kuyruk sistemi (BullMQ)
- ✅ **Ölçeklenebilir Mimari**: Mikroservis odaklı tasarım
- ✅ **Güvenli**: Rate limiting, webhook doğrulama ve anti-abuse mekanizmaları
- ✅ **Mobil-Öncelikli**: Ergonomik klavye ve kısa mesajlar
- ✅ **Çoklu Dil Desteği**: i18n ile Türkçe ve İngilizce
- ✅ **Medya Yönetimi**: S3/MinIO entegrasyonu
- ✅ **Ödeme Sistemi**: Telegram Payments 2.0
- ✅ **Gözlemlenebilirlik**: Prometheus metrikleri, OpenTelemetry, Winston logging
- ✅ **Test Edilebilir**: Jest ile unit ve integration testler

## 📋 Gereksinimler

- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose (opsiyonel)

## 🛠️ Kurulum

### 1. Repository'yi klonlayın

```bash
git clone <repository-url>
cd newage_bot
```

### 2. Bağımlılıkları yükleyin

```bash
npm install
```

### 3. Docker ile hizmetleri başlatın (Önerilen)

```bash
docker-compose up -d
```

Bu komut aşağıdaki servisleri başlatacaktır:
- PostgreSQL (port 5432)
- Redis (port 6379)
- MinIO (port 9000/9001)

### 4. Çevre değişkenlerini ayarlayın

`.env` dosyasını oluşturun:

```bash
cp .env.example .env
```

`.env` dosyasını düzenleyin:

```env
BOT_TOKEN=your_bot_token_from_botfather
WEBHOOK_SECRET=your_random_secret_string
WEBHOOK_URL=https://your-domain.com/telegram/webhook
PORT=3000
DATABASE_URL=postgresql://newage:newage@localhost:5432/newage_bot?schema=public
REDIS_HOST=localhost
REDIS_PORT=6379
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=minioadmin
AWS_SECRET_ACCESS_KEY=minioadmin
S3_BUCKET_NAME=newage-bot-media
S3_ENDPOINT=http://localhost:9000
ADMIN_USER_IDS=your_telegram_id
```

### 5. Veritabanını migrate edin

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 6. Bot'u başlatın

Development modunda:
```bash
npm run dev
```

Production modunda:
```bash
npm run build
npm start
```

## 📁 Proje Yapısı

```
newage_bot/
├── src/
│   ├── bot/                    # Bot modülleri
│   │   ├── commands/          # Komut işleyicileri
│   │   ├── middlewares/       # Middleware'ler
│   │   ├── scenes/            # Scene/Wizard'lar
│   │   ├── inline/            # Inline mod işleyicileri
│   │   └── keyboards/         # UI klavye yardımcıları
│   ├── services/              # İş mantığı servisleri
│   ├── infra/                 # Altyapı konfigürasyonları
│   ├── types/                 # TypeScript tipler
│   ├── utils/                 # Yardımcı fonksiyonlar
│   ├── locales/               # Çoklu dil dosyaları
│   └── worker.ts              # Background job worker
├── tests/                     # Test dosyaları
├── prisma/                    # Prisma şemaları
└── dist/                      # Derlenmiş dosyalar
```

## 📚 Kullanım

### Komutlar

- `/start` - Bot'u başlat
- `/help` - Yardım menüsü
- `/menu` - Ana menü
- `/settings` - Ayarlar
- `/register` - Kullanıcı kaydı

### Admin Komutları

- `/stats` - Bot istatistikleri
- `/backup` - Yedekleme başlat

### API Endpoints

- `GET /health` - Sağlık kontrolü
- `GET /metrics` - Prometheus metrikleri
- `POST /telegram/webhook` - Telegram webhook

## 🧪 Test

Tüm testleri çalıştır:
```bash
npm test
```

Test coverage raporu:
```bash
npm run test:coverage
```

Watch modunda test:
```bash
npm run test:watch
```

## 📊 Gözlemlenebilirlik

### Metrikler

Bot metrikleri Prometheus formatında `/metrics` endpoint'inde mevcuttur:

- `bot_updates_total` - Toplam update sayısı
- `bot_handler_latency_seconds` - İşlem gecikmesi
- `bot_errors_total` - Hata sayısı
- `queue_jobs_total` - Kuyruk iş istatistikleri

### Loglar

Log dosyaları:
- Development: Console output
- Production: `logs/combined.log` ve `logs/error.log`

## 🔒 Güvenlik

### Rate Limiting

Bot aşağıdaki limitlere sahiptir:
- Global: 100 istek/dakika
- Komut: 30 istek/dakika
- Mesaj: 50 istek/dakika
- Callback: 100 istek/dakika

### Webhook Güvenliği

Webhook URL'i secret token ile doğrulanır. Telegram, tüm webhook çağrılarında bu token'ı header'da gönderir.

## 🚀 Deployment

### Docker ile

```bash
docker build -t newage-bot .
docker run -d --name newage-bot -p 3000:3000 --env-file .env newage-bot
```

### PM2 ile

```bash
npm install -g pm2
pm2 start dist/index.js --name newage-bot
```

### Kubernetes

Kubernetes manifestleri `k8s/` klasöründe mevcuttur.

## 📖 API Dokümantasyonu

### Webhook Signature Doğrulama

```typescript
const signature = req.headers['x-telegram-bot-api-secret-token'];
if (signature !== process.env.WEBHOOK_SECRET) {
  return res.status(401).send('Unauthorized');
}
```

### Metrics Entegrasyonu

```typescript
import { metrics } from './services/metrics';

metrics.incrementUpdate('message', 'start');
metrics.observeLatency('message', 'start', 0.123);
```

## 🔧 Konfigürasyon

### Prisma

Yeni migration oluştur:
```bash
npm run prisma:migrate -- --name migration_name
```

Prisma Studio:
```bash
npm run prisma:studio
```

### Redis Queue

Yeni job ekle:
```typescript
import { QueueManager } from './infra/redis';

await QueueManager.addJob('notification', {
  userId: '123',
  message: 'Hello',
});
```

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Commit yapın (`git commit -m 'Add amazing feature'`)
4. Push yapın (`git push origin feature/amazing-feature`)
5. Pull Request oluşturun

## 📝 Lisans

Bu proje MIT lisansı altında lisanslanmıştır.

## 👥 Destek

Sorularınız için:
- GitHub Issues
- Telegram: @your_username

## 🎯 Roadmap

- [ ] Websocket desteği
- [ ] GraphQL API
- [ ] Kubernetes Helm charts
- [ ] E2E testler
- [ ] CI/CD pipeline
- [ ] Backup/Restore otomasyonu

## 📦 Dependencies

### Ana Bağımlılıklar

- **telegraf** - Telegram Bot API framework
- **@prisma/client** - Prisma ORM client
- **bullmq** - Redis tabanlı queue sistemi
- **ioredis** - Redis client
- **winston** - Logging library
- **@opentelemetry** - Observability
- **prom-client** - Prometheus metrics

### Development Dependencies

- **typescript** - TypeScript compiler
- **tsx** - TypeScript runtime
- **jest** - Testing framework
- **eslint** - Linting
- **prettier** - Code formatting
- **prisma** - Database toolkit

## ⚡ Performance

- P95 yanıt süresi: < 200ms
- Bellek kullanımı: < 512MB
- CPU kullanımı: < %20
- Disk I/O: Optimize edilmiş

## 🔍 Troubleshooting

### Bağlantı sorunları

```bash
# Redis bağlantısını test et
redis-cli ping

# PostgreSQL bağlantısını test et
psql postgresql://newage:newage@localhost:5432/newage_bot -c "SELECT 1;"
```

### Log seviyesi

Development için:
```env
LOG_LEVEL=debug
```

Production için:
```env
LOG_LEVEL=info
```

## 📞 İletişim

- Email: your-email@example.com
- Telegram: @your_username
- GitHub: @your_username

---

NewAge Bot © 2024 - Tüm hakları saklıdır.

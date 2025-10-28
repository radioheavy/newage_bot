# Katkıda Bulunma Rehberi

Bu dokümanda NewAge Bot projesine nasıl katkıda bulunacağınızı öğreneceksiniz.

## Geliştirme Ortamı Kurulumu

### Gereksinimler
- Node.js 20+
- Docker & Docker Compose
- Git
- PostgreSQL (docker-compose ile)
- Redis (docker-compose ile)

### Kurulum

1. Repository'yi fork edin ve klonlayın:
```bash
git clone https://github.com/your-username/newage_bot.git
cd newage_bot
```

2. Bağımlılıkları yükleyin:
```bash
npm install
```

3. Docker servislerini başlatın:
```bash
docker-compose up -d
```

4. Environment dosyasını oluşturun:
```bash
cp .env.example .env
```

5. Veritabanını migrate edin:
```bash
npm run prisma:migrate
```

## Kod Standartları

### TypeScript

- TypeScript strict mode etkin
- `any` kullanımından kaçının
- Interface'ler öncelikle
- Type definitions açık ve anlaşılır olmalı

### Linting & Formatting

Kodunuz commit edilmeden önce şu kontrollerden geçmelidir:

```bash
npm run lint        # ESLint kontrolü
npm run format      # Prettier formatting
```

Ya da tek komutla:
```bash
npm run lint:fix
```

### Naming Conventions

- **Dosya adları**: kebab-case (`user-service.ts`)
- **Class adları**: PascalCase (`UserService`)
- **Function adları**: camelCase (`getUserById`)
- **Constant adları**: SCREAMING_SNAKE_CASE (`MAX_RETRY_COUNT`)
- **Enum adları**: PascalCase (`PaymentStatus`)
- **Enum değerleri**: SCREAMING_SNAKE_CASE (`COMPLETED`)

## Commit Mesajları

Conventional Commits standardını takip edin:

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Type'lar:
- `feat`: Yeni özellik
- `fix`: Bug düzeltmesi
- `docs`: Dokümantasyon değişikliği
- `style`: Kod formatı (syntax değişikliği yok)
- `refactor`: Code refactoring
- `test`: Test ekleme/güncelleme
- `chore`: Build process, package.json güncelleme

### Örnekler:
```bash
feat(user): add user registration endpoint
fix(api): resolve webhook signature validation issue
docs(readme): update installation instructions
test(userService): add unit tests for createUser method
```

## Pull Request Süreci

### 1. Branch Oluşturun

```bash
git checkout -b feature/your-feature-name
```

### 2. Geliştirme

- Kodunuzu yazın
- Testleri yazın/güncelleyin
- Lint ve format kontrollerini çalıştırın

### 3. Test

```bash
npm test
npm run test:coverage
```

Coverage %80'in altında olmamalıdır.

### 4. Commit

```bash
git add .
git commit -m "feat(user): add user profile endpoint"
```

### 5. Push

```bash
git push origin feature/your-feature-name
```

### 6. Pull Request

GitHub'da Pull Request oluşturun ve şu şablonu doldurun:

```markdown
## Açıklama

Bu PR neyi çözüyor?

## Değişiklikler

- [ ] Yeni özellik
- [ ] Bug düzeltmesi
- [ ] Breaking change
- [ ] Dokümantasyon

## Test

- [ ] Unit testler eklendi/güncellendi
- [ ] Integration testler eklendi/güncellendi
- [ ] Manual test yapıldı

## Checklist

- [ ] Kod review'ından geçti
- [ ] Dokümantasyon güncellendi
- [ ] Testler başarılı
- [ ] Coverage %80+
```

## Code Review Kriterleri

### ✅ İyi Kod
- Açık ve anlaşılır
- Tek sorumluluk prensibi
- DRY (Don't Repeat Yourself)
- SOLID prensipleri
- İyi dokümantasyon

### ❌ Kaçınılması Gerekenler
- Magic numbers (sabitler kullanın)
- Deep nesting (max 3 seviye)
- Commented out code
- Console.log (logger kullanın)
- Async/await without try/catch

## Test Yazma

### Unit Testler

```typescript
describe('UserService', () => {
  it('should create a new user', async () => {
    const user = await userService.createUser(mockUserData);
    expect(user).toBeDefined();
    expect(user.id).toBeDefined();
  });
});
```

### Test Best Practices

- Her function için test yazın
- Happy path ve edge case'leri test edin
- Mock'ları doğru kullanın
- Test adları açıklayıcı olsun
- Setup/teardown kullanın

## Dokumentasyon

### API Dokümantasyonu

```typescript
/**
 * User oluşturur
 * @param userData - Kullanıcı bilgileri
 * @returns Oluşturulan kullanıcı
 * @throws {ValidationError} Geçersiz veri
 */
async function createUser(userData: UserData): Promise<User> {
  // ...
}
```

### README Güncellemeleri

Yeni özellik eklediyseniz README'yi güncelleyin:
- Kurulum adımları
- Kullanım örnekleri
- Yeni API endpoint'leri

## Güvenlik

### ❌ Saklamayın
- API key'ler (.env kullanın)
- Database credentials (env kullanın)
- Bot token'ları (env kullanın)

### ✅ Yapın
- Webhook signature kontrolü
- Input validation
- Rate limiting
- SQL injection koruması (Prisma otomatik)

## Performance

- N+1 query'lerden kaçının
- Lazy loading kullanın
- Caching stratejisi uygulayın
- Batch operations tercih edin

## Troubleshooting

### Yaygın Sorunlar

1. **Prisma migration hatası**
```bash
npx prisma migrate reset
```

2. **Redis connection refused**
```bash
docker-compose restart redis
```

3. **Port already in use**
```bash
lsof -ti:3000 | xargs kill
```

## İletişim

Sorularınız için:
- GitHub Discussions
- Email: dev@newagebot.com
- Telegram: @newagebot_dev

## Lisans

Bu projede yaptığınız katkılar MIT lisansı altında lisanslanacaktır.

---

Katkılarınız için teşekkürler! 🎉

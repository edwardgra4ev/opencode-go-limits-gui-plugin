# OpenCode Go Limits для OpenCode Desktop

Плагин для нижней полосы OpenCode 2 Desktop: показывает остаток лимитов OpenCode Go —
5-часовой, недельный и месячный метры в виде маленьких круговых диаграмм с процентами и
временем до сброса.

<p align="center">
  <img src="assets/preview.svg" alt="Анимированное превью: полоса лимитов OpenCode Go внизу окна OpenCode Desktop — кольца растут, на 80% желтеют, на 100% краснеют, затем сбрасываются" width="1120">
</p>

English version: [README.md](README.md).

## Требования

- OpenCode Desktop с GUI-контрактом плагинов 1.23 (в комплекте `@opencode/plugin` 2.7.x).
  GUI-API плагинов экспериментальный и может меняться между релизами.
- Подписка OpenCode Go с ключом, подключённым к OpenCode (`/connect` → OpenCode Go).
- Node.js 20+ — только для разработки (typecheck). Плагин загружает исходники TypeScript
  напрямую: сборки и собранного артефакта нет.

## Установка из git (рекомендуется)

```bash
git clone https://github.com/edwardgra4ev/opencode-go-limits-gui-plugin \
  ~/.config/opencode/plugins/go-limits
```

Добавь плагин в `~/.config/opencode/opencode.json`:

```jsonc
{
  "plugins": ["./plugins/go-limits"],
}
```

Один раз перезапусти OpenCode Desktop. Полоса появится в правом нижнем углу окна.

## Установка из архива релиза

1. Скачай `opencode-go-limits-gui-plugin-vX.Y.Z.zip` из
   [Releases](https://github.com/edwardgra4ev/opencode-go-limits-gui-plugin/releases).
2. Распакуй в `~/.config/opencode/plugins/go-limits`.
3. Добавь `"./plugins/go-limits"` в `plugins` в `~/.config/opencode/opencode.json`.
4. Перезапусти Desktop.

В архиве только исходники — собирать или компилировать ничего не нужно.

## Установка из любого каталога

Плагин грузится из любого пути — укажи его в `plugins` абсолютно или относительно каталога
конфигурации:

```jsonc
{
  "plugins": ["/mnt/hdd/Dev/opencode-go-limt"],
}
```

## Что показывается

| Метр | Окно |
| --- | --- |
| 5 ч | 20% месячного лимита, стартует с первого использования, длится пять часов |
| Неделя | 50% месячного лимита, сброс в понедельник 00:00 UTC |
| Месяц | месячный лимит, сбрасывается с началом оплаченного периода |

Цвета кольца:

| Расход | Цвет |
| --- | --- |
| `< 80%` | приглушённый цвет темы (`text-weak`) |
| `80–99%` | жёлтый (`status-warning`) |
| `≥ 100%` или статус API не `ok` | красный (`status-danger`) |

В палитре команд есть **Обновить лимиты OpenCode Go**; в остальное время полоса опрашивает
сервер раз в 60 секунд, ответы сервера кэшируются на 60 секунд. Если при старте RPC ещё
недоступен (например, серверная часть не зарегистрировалась), полоса повторяет попытку
каждые 5 секунд, не больше 12 раз (около минуты). При ошибке запроса вместо метров
показывается строка ошибки (`Лимиты Go: <причина>`).

## Нет ключа — нет виджета

Серверная часть читает ключ `opencode-go` из `auth.json`, который использует сам OpenCode
(`$XDG_DATA_HOME/opencode/auth.json`, `~/.local/share/opencode/auth.json`,
`~/Library/Application Support/opencode/auth.json` или `%APPDATA%\opencode\auth.json`).
Чтобы указать явный путь к `auth.json`, задай `OPENCODE_AUTH`.

Без ключа плагин не регистрирует RPC, а окно не рисует ни полосу, ни команду обновления;
стартовые повторы прекращаются примерно через минуту. Если ключ добавили позже — перезагрузи
плагины (или перезапусти Desktop): проверка выполняется только при загрузке плагина.

Запросы идут только на `https://opencode.ai/inference/go/v1/usage`; на другие хосты ключ не
отправляется.

## Разработка

```bash
npm install
npm run typecheck   # проверяет src/ и gui/
```

Сборки нет: правь `gui/init.ts`, `gui/locales/*.json` или `src/*.ts` и перезагрузи плагины
в OpenCode Desktop (после первой установки плагина — перезапусти Desktop). В архивах релизов
те же исходники; артефакта `dist/` нет.

## Релизы

CI (`.github/workflows/ci.yml`) запускает `npm ci` и `npm run typecheck` на пуши в `main`
и pull request. Release (`.github/workflows/release.yml`) срабатывает на тег `v*`: typecheck,
сверяет тег с версиями в `package.json` и `gui/plugin.toml`, пакует
`opencode-go-limits-gui-plugin-<tag>.zip` с исходниками и документацией и публикует GitHub
Release с автоматическими release notes:

```bash
npm version minor --no-git-tag-version   # 0.2.0 → 0.3.0 (или: npm version patch)
# пропиши version = "0.3.0" в gui/plugin.toml
git commit -am "Release v0.3.0"
git tag v0.3.0
git push origin main --tags
```

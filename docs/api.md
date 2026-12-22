# API

База: `http://localhost:8080`. JSON, JWT Bearer (`POST /v1/auth/token`).
Route id-тата в `backend/routes.baga` са стабилни — не се пренареждат
(OpenAPI operationId). Нови пътища взимат следващ свободен id (140+ са
вътрешните документи). Статичният сегмент (`next-number`) е **преди** `{id}`.

Пълен OpenAPI: `GET /openapi.json`.

## Система и вход

| Метод | Път |
|--------|-----|
| GET | `/health` `/ready` `/readyz` `/v1/meta` `/openapi.json` `/metrics` |
| POST | `/v1/auth/token` `{email, password}` → JWT или `{mfa:"totp", mfa_token}` |
| POST | `/v1/auth/mfa` `{mfa_token, code}` → JWT (TOTP или резервен код) |
| GET | `/v1/auth/registration-status` `{registration_enabled: 0\|1}` |
| POST | `/v1/auth/register` `{email, name, password, company_name, company_eik, …}` |
| POST | `/v1/auth/forgot-password` `{email}` |
| POST | `/v1/auth/reset-password` `{token, password}` |
| GET | `/v1/me` |
| POST | `/v1/me/totp/start` `/confirm` `/disable` |
| GET/PUT | `/v1/active-company` |

## Фирма и настройки

| Метод | Път |
|--------|-----|
| CRUD | `/v1/companies` |
| GET | `/v1/companies/{id}/settings` |
| POST/PATCH/DELETE | `/v1/companies/{id}/locations`, `/v1/company-locations/{id}` |
| също | `beneficial-owners`, `ultimate-parents`, `document-series` |

`company.settings` е JSON обект. Ключът `default_accounts` е карта
`роля → id на сметка` за автоматизация: `customers`, `suppliers`,
`vat_purchase`, `vat_sale`, `cash`, `card_purchase`, `card_sale`,
`revenues`, `expenses`, `inventory`. Осчетоводяването и банковите
шаблони/предложения ги ползват; липсваща роля пада на стандартния номер.

## Номенклатури

`/v1/accounts`, `/v1/counterparts`, `/v1/products`, `/v1/units`,
`/v1/vat-exemptions`. `POST /v1/accounts/seed-saft` пълни липсващите
сметки от NRA_Nom_Accounts (същото става при създаване на фирма).

VIES (нужен JWT; ключът е на **активната** фирма):

| Метод | Път | Бележка |
|--------|-----|---------|
| GET | `/v1/counterparts/vies-lookup?vat=` | справка, без запис |
| POST | `/v1/counterparts/vies` | създава контрагент `{vat_number, counterpart_type?}` |

Отговорът на lookup: `valid`, `name`, `address` / `vies_address` (суров),
`street_name`, `building_number`, `address_building`,
`additional_address_detail`, `address_type`, `city`, `post_code`, `region`,
`country_code`, `vat_number`, `parse_ok`, `parse_note`.
Разделянето е само ако в настройките на активната фирма има `mistral_api_key`.

`POST /v1/addresses/parse` приема `{address, country?, city?, post_code?}`
и връща същите SAF-T полета без запис. Област извън `BG-01`…`BG-28` за
български адрес се изчиства.

## Фактури и дневник

| Метод | Път |
|--------|-----|
| CRUD | `/v1/invoices` |
| GET | `/v1/invoices/next-number?document_type=&direction=` |
| POST | `/v1/invoices/{id}/post` |
| GET | `/v1/invoices/{id}/print?format=pdf\|docx\|odt` |
| GET | `/v1/invoices/{id}/ubl` |
| GET/POST | `/v1/journal`, GET/PUT/DELETE `/v1/journal/{id}` |
| POST | `/v1/journal/bulk/delete` `{ids: […]}` |

`GET /v1/journal` филтри (сървърни, с пагинация `limit`/`offset` и `total`):
`q` (описание/документ/контрагент), `date_from`, `date_to`, `vat_type`
(`purchase`/`sales`/`no_vat`), `counterpart_id`, `account_id` (редове по
сметката). Всеки ред носи количество и курс (универсална статия):
`fx_quantity`, `fx_rate`, `currency`; `amount` е в основната валута. За
основната валута (EUR) `fx_quantity=amount`, `fx_rate=1`.

Печатът връща файл `{номер}_{вид}.ext`: `0000000078_invoice.pdf`, `…_credit_note.docx`, `…_debit_note.odt`.

## Вътрешни документи и склад

| Метод | Път |
|--------|-----|
| CRUD | `/v1/internal-docs` |
| GET | `/v1/internal-docs/next-number` |
| POST | `/v1/internal-docs/{id}/confirm` — **без** journal_entries |
| GET | `/v1/internal-docs/{id}/print?format=` |
| GET | `/v1/inventory/at-location?location_id=` |
| CRUD | `/v1/material-issues` — изписване на материали (чернова → потвърден) |
| POST | `/v1/material-issues/{id}/confirm` — изважда от склада (WAC/FIFO/LIFO) + запис Дт разход / Кт складова |
| POST | `/v1/material-issues/{id}/unpost` — връща количеството + трие записа |
| GET/POST | `/v1/stock/rules`, DELETE `/v1/stock/rules/{id}` — правила за изписване |

`material-issues` ред: `{product_id, quantity, account_id?}`. Без изрична
разходна сметка се ползва правило за материал по складовата сметка на
артикула. `stock/rules` (настройки „Склад"): `{kind: goods|production|material,
inventory_account_id, offset_account_id, clearing_account_id?}` — коя складова
сметка към коя насрещна се изписва; междинна сметка само за продукция.

## Периоди и начални салда

| Метод | Път |
|--------|-----|
| GET | `/v1/accounting-periods?year=` — 12 месеца; липсващ ред = отворен |
| POST | `/v1/accounting-periods/close` `{year, month, notes, closed_at}` |
| POST | `/v1/accounting-periods/reopen` `{year, month}` |
| GET | `/v1/opening-balances?year=` |
| POST | `/v1/opening-balances` |
| PATCH/DELETE | `/v1/opening-balances/{id}` |

## Справки

JSON на екрана (сумите с точка); файлът е XHTML таблица → reportbaga
(`report_from_html_io`), като печата на фактури. Формати: `pdf`, `xlsx`,
`ods`. В таблицата за експорт сумите са със запетая; XLSX/ODS ги пишат
като числа, за да ги чете български Excel/Google Sheets.

| Метод | Път |
|--------|-----|
| GET | `/v1/reports?kind=&from=&to=&account=&counterpart_id=` |
| GET | `/v1/reports/export?kind=&from=&to=&account=&counterpart_id=&format=` |

`kind`: `trial_balance`, `general_ledger`, `correspondence_ledger`,
`chronological`, `counterpart_trial`, `counterpart_chrono`,
`balance_sheet`, `income_statement`, `cash_flow`, `equity`. Датите са ISO
`YYYY-MM-DD`. `account` е префикс на номера. По контрагент `counterpart_id`
е задължителен. `correspondence_ledger` е главна книга по Дт/Кт двойки
(без дати и документи): `debit_lead` и `credit_lead`. Финансовите отчети
се пълнят от формули в Настройки (салда `+304Д`, обороти `+702ОК`,
кореспонденции `+304Д/401К`).

## Договори, прикачени файлове и плащане

База `/v1/contracts`, право `accounting:read` (четене) / `accounting:write`.

| Метод | Път | Описание |
|-------|-----|----------|
| GET/POST | `/v1/contracts` | списък (страници) / нов договор |
| GET/PATCH/DELETE | `/v1/contracts/{id}` | детайл (график/месеци/анекси/одит) / редакция / триене |
| POST | `/v1/contracts/{id}/status` | статус (pause/resume/complete/terminate) |
| POST | `/v1/contracts/{id}/skip-month`, `/unskip-month` | пропуснат месец при абонамент |
| POST | `/v1/contracts/{id}/invoice-month` | чернова фактура за месец |
| POST | `/v1/contracts/{id}/invoice-item` | чернова фактура за ред от графика |
| POST | `/v1/contracts/{id}/annexes` | анекс (± сума) |
| DELETE | `/v1/contracts/{id}/annexes/{annex_id}` | триене на последния анекс |

| Метод | Път | Описание |
|-------|-----|----------|
| GET/POST | `/v1/attachments/{doc_type}/{doc_id}` | списък / multipart качване (до 20 MB) |
| GET | `/v1/attachments/{id}/download` | сваляне на файл |
| DELETE | `/v1/attachments/{id}` | триене на файл |

| Метод | Път | Описание |
|-------|-----|----------|
| POST | `/v1/invoices/{id}/pay` | плащане на осчетоводена фактура (статия `payment`) |
| POST | `/v1/invoices/{id}/unpay` | отмяна на плащането |

## ТРЗ (заплати)

База `/v1/payroll`, право `accounting:read` (четене) / `accounting:write` /
`accounting:post` (РПВ). Сумите са низове, датите ISO.

| Метод | Път | Описание |
|-------|-----|----------|
| GET/PUT | `/v1/payroll/settings` | фирмени ТРЗ настройки |
| GET/POST/PATCH/DELETE | `/v1/payroll/positions`, `/positions/{id}` | длъжности |
| GET/POST/PATCH/DELETE | `/v1/payroll/employees`, `/employees/{id}` | служители |
| GET/POST/PATCH/DELETE | `/v1/payroll/employees/{id}/terms`, `/employee-terms/{id}` | договори/анекси |
| GET/POST/DELETE | `/v1/payroll/holidays`, `/holidays/{id}` | фирмени празници |
| GET/PUT | `/v1/payroll/calendar/{year}/{month}` | работен календар |
| GET | `/v1/payroll/rate-categories` | категории труд |
| GET/POST/PATCH/DELETE | `/v1/payroll/rate-periods`, `/rate-periods/{id}` | осиг. периоди |
| POST | `/v1/payroll/rate-periods/seed` | seed на категориите |
| GET/POST/PATCH/DELETE | `/v1/payroll/absences`, `/absences/{id}` | отсъствия |
| GET/POST/PATCH/DELETE | `/v1/payroll/adjustments`, `/adjustments/{id}` | корекции |
| GET/POST/PATCH/DELETE | `/v1/payroll/pay-items`, `/pay-items/{id}` | постоянни пера |
| GET/POST/PATCH/DELETE | `/v1/payroll/garnishments`, `/garnishments/{id}` | запори |
| GET/POST/PATCH/DELETE | `/v1/payroll/shifts`, `/shifts/{id}` | смени |
| GET/PUT | `/v1/payroll/schedules` | месечен график |
| POST | `/v1/payroll/schedules/copy` | копиране от предходен месец |
| GET/POST/PATCH/DELETE | `/v1/payroll/piece-cards`, `/piece-cards/{id}` | сделни карти |
| POST | `/v1/payroll/piece-cards/{id}/status` | draft↔approved |
| GET/POST/PATCH/DELETE | `/v1/payroll/civil-contracts`, `/civil-contracts/{id}` | граждански договори |
| POST | `/v1/payroll/civil-contracts/{id}/paid` | платен/неплатен |
| GET | `/v1/payroll/doc-context` | контекст за документи |
| GET/POST/PATCH/DELETE | `/v1/payroll/documents`, `/documents/{id}` | документи по шаблони |
| GET/POST | `/v1/payroll/runs`, `/calculate` | ведомости / изчисление |
| GET | `/v1/payroll/runs/{year}/{month}` | детайл на ведомост |
| POST | `/v1/payroll/runs/{id}/status` `/post` `/unpost` | статус / РПВ |
| DELETE | `/v1/payroll/runs/{id}` | изтриване на чернова |
| GET | `/v1/payroll/runs/{year}/{month}/d1-preview` `/d1` `/d6` `/d6-tax` | НАП Д1/Д6 |
| POST | `/v1/payroll/etz` `/etz123` | ЕТЗ Прил. №1 / №2 |
| GET | `/v1/payroll/sick-overview` | преглед болнични |
| GET | `/v1/payroll/pril9/{id}` | Приложение №9 |
| GET | `/v1/payroll/benefit-absences` | обезщетения |
| GET | `/v1/payroll/pril10/{id}` | Приложение №10/№11 |
| GET/PUT | `/v1/payroll/posting-settings` | сметки на РПВ |
| GET | `/v1/payroll/mass-payments/preview` `/export` | масови плащания |
| GET | `/v1/payroll/timesheet` `/vacations` `/leave-schedule` `/self-insured` `/annual-reports` | справки |

## Банки

| Метод | Път |
|--------|-----|
| CRUD | `/v1/bank-accounts` |
| GET | `/v1/bank-transactions?bank_account_id=&status=&date_from=&date_to=` |
| POST | `/v1/bank-transactions/preview` `{bank_account_id, filename, content_base64}` |
| POST | `/v1/bank-transactions/import` — същият payload; записва новите |
| POST | `/v1/bank-transactions/{id}/book` `{contra_account_id, counterpart_id?, bank_rate?}` (или стария `{debit_account_id, credit_account_id}`); при валута и `bank_rate` ≠ ЕЦБ се добавя ред 624/724 за курсовата разлика |
| POST | `/v1/bank-transactions/{id}/reallocate` `{account_id, counterpart_id?}` или `{manual: 1, counterpart_id?}` (ръчни редове през `PUT /v1/journal/{id}`, маркира разнесен) |
| POST | `/v1/bank-transactions/{id}/unbook` — връща в чернова (изтрива записа) |
| DELETE | `/v1/bank-transactions/{id}` — изтрива транзакцията и свързания запис |
| POST | `/v1/bank-transactions/bulk` `{action: "unbook"\|"delete", ids: […]}` — групово, в една транзакция |

Формати на извлечението: OBB XML, ISO camt.053, PostBank XML, MT-940, CSV.
Прегледът маркира дубликати преди импорт.

## ДДС, дивиденти, производство, SAF-T, валута, ДМА

| Метод | Път |
|--------|-----|
| GET | `/v1/vat/registers?period=` `/v1/vat/return?period=` |
| GET | `/v1/vat/export?period=&type=deklar\|pokupki\|prodagbi\|zip` |
| GET | `/v1/vat/operations/codes` — кодове за колоните (покупки/продажби) |
| GET/POST | `/v1/vat/operations` — списък (seed при първо отваряне) / нова операция |
| PATCH/DELETE | `/v1/vat/operations/{id}` — редакция (име, сметки, протокол) / триене |
| GET | `/v1/vat/margin` — протоколи за маржа (чл.90) |
| GET | `/v1/vat/margin/preview?month=YYYY-MM` — преглед по стока + грешки |
| POST | `/v1/vat/margin` `{month}` — създава потвърден протокол и статия 702/4532 |
| DELETE | `/v1/vat/margin/{id}` — трие протокола и статията |
| GET/POST | `/v1/oss/reports` — OSS отчети (чл.119 ал.5) |
| GET/PATCH/DELETE | `/v1/oss/reports/{id}` — детайл / редакция (само чернова) / триене |
| GET | `/v1/oss/reports/{id}/preview` — грешки + обобщение по държава/ставка |
| POST | `/v1/oss/reports/{id}/confirm` `/unpost` — статия 411/приход/4534 / връщане в чернова |
| GET | `/v1/oss/month/{month}` — основа за месеца и дали е деклариран |
| POST/DELETE | `/v1/oss/month/{month}/declare` — документ вид 81 в дневника / премахване |
| GET | `/v1/oss/quarter/{year}/{quarter}` `/register` — справка чл.159 / регистър |
| POST | `/v1/oss/quarter/{year}/{quarter}/freeze` `/submit` `/unsubmit` |
| GET/POST | `/v1/oss/rates` — OSS ставки по държава |
| POST/DELETE | `/v1/oss/rates/{id}/copy`, `/v1/oss/rates/{id}` |
| CRUD | `/v1/dividend-distributions` — PATCH `{status}` за одобрение / връщане |
| POST | `/v1/dividends/{id}/pay` `{is_paid, payment_date}` — само след одобрение |
| CRUD | `/v1/recipes` (BOM: изход + материали + фира) |
| GET/POST/GET id/DELETE | `/v1/production-orders` (няма PATCH; редовете идват от рецептата) |
| POST | `/v1/production-orders/{id}/confirm` — изписване + заприход + запис 611 |
| GET | `/v1/saft/export?period=&mode=monthly\|ondemand\|annual&date_from=&date_to=` | схема V1.0.3; валидна за подавания от 01.11.2026, включително за стари периоди. Месечен: сметкоплан, фактури, плащания. Годишен: активи (вкл. неамортизируеми). При поискване: наличност и стокови движения за период от-до |
| GET | `/v1/saft/nomenclatures?kind=&search=` |
| GET | `/v1/fs/lines?statement=balance\|pl\|cashflow\|equity` |
| GET/PUT | `/v1/fs/formulas?statement=` / `{statement, line_code, formula}` |
| POST | `/v1/fs/formulas/defaults` `/validate` `/clear` |
| GET | `/v1/saft/movement-mappings?kind=stock\|asset\|cash` |
| POST | `/v1/saft/movement-mappings` `{kind, type_code, debit_account, credit_account, …}` |
| POST | `/v1/saft/movement-mappings/defaults` `{kind}` — само ако няма редове за този вид |
| PATCH/DELETE | `/v1/saft/movement-mappings/{id}` |
| GET | `/v1/exchange-rates`, `/v1/exchange-rates/rate?currency=&date=` |
| GET | `/v1/exchange-rates/cross?from=&to=&date=` — кръстосан курс през EUR (ЕЦБ, as-of) |
| POST | `/v1/exchange-rates/import` |
| GET | `/v1/fx/open-items?date=` — отворени валутни позиции към дата |
| POST | `/v1/fx/revalue` `{date}` — преоценка; курсови разлики по 624/724 |
| CRUD | `/v1/fixed-asset-categories`, `/v1/fixed-assets` |
| POST | `/v1/fixed-assets/depreciation/preview` и `/post` |
| POST | `/v1/fixed-assets/{id}/revalue\|move\|conserve\|end-conserve\|dispose` |
| GET | `/v1/fixed-assets/{id}/events` |

`move` приема JSON `{ "location_id": N, "event_date", "reason" }`.

## Производствени документи

| Метод | Път | Описание |
|-------|-----|----------|
| GET | `/v1/production-receipts/preview?month=` | преглед на ръчен приход на продукция |
| GET/POST | `/v1/production-receipts` | списък / нов документ (чернова) |
| GET/PATCH/DELETE | `/v1/production-receipts/{id}` | детайл / редакция / триене |
| POST | `/v1/production-receipts/{id}/confirm` `/unpost` | потвърждаване със статия / връщане в чернова |
| GET | `/v1/production-receipts/{id}/pdf` | PDF на документа |
| GET/POST | `/v1/kits` | комплекти (стоки 304 / продукция 303) |
| GET/PATCH/DELETE | `/v1/kits/{id}` | детайл / редакция / триене |
| POST | `/v1/kits/{id}/confirm` `/unpost` | потвърждаване / връщане |
| GET | `/v1/kits/{id}/pdf` | PDF на комплекта |
| GET/POST | `/v1/production-cards` | месечни производствени карти |
| GET/PATCH/DELETE | `/v1/production-cards/{id}` | детайл / редакция / триене |
| GET | `/v1/production-cards/{id}/preview` `/linkable` | преглед / свободни поръчки за закачане |
| POST | `/v1/production-cards/{id}/confirm` `/unpost` | потвърждаване / връщане |
| GET | `/v1/production-cards/{id}/pdf` | PDF на картата |
| POST | `/v1/production-orders/{id}/copy` `/link` `/unlink` | копиране / закачане / откачане |
| GET | `/v1/production-orders/{id}/pdf` | PDF на поръчката |

## Админ, фирмени потребители и архив

| Метод | Път |
|-------|-----|
| GET | `/v1/admin/access` — потребители с членства, роли, фирми |
| GET | `/v1/admin/login-events?user=&event=&limit=&offset=` |
| POST | `/v1/admin/users/{id}/revoke-sessions` |
| GET/POST | `/v1/companies/{id}/users` — потребители на фирма |
| PATCH/DELETE | `/v1/companies/{id}/users/{user_id}` |
| GET | `/v1/companies/{id}/archive` — ZIP архив (manifest.json + data.json) |
| POST | `/v1/companies/import-archive` `{content_base64}` |

## Допълнителни маршрути

| Метод | Път |
|-------|-----|
| POST | `/v1/auth/logout` `/confirm-email` `/resend-confirmation`; `PATCH /v1/me` |
| GET | `/v1/audit-logs`, `/v1/audit-logs/{entity_type}/{entity_id}` |
| PATCH | `/v1/journal/{id}`, `/v1/material-issues/{id}` |
| POST | `/v1/products/translate` `{text}` (Mistral) |
| GET | `/v1/bank-formats`, `/v1/saft/preview?period=&mode=` |
| POST | `/v1/bank-transactions/bulk/delete` `{ids}`, `/auto-allocate/preview`, `/{id}/book/preview` |
| POST | `/v1/stock/rebuild`, `/v1/stock/writeoff` `{month|until}` |

## Админ, SMTP, S3, потребители

SMTP и S3 **не са Baga пакети**. Python sidecar `:5050` (`scripts/py/sidecar.py`).
Backend-ът му говори HTTP. `POST /s3-backup` прави логически dump на
редовете от rocksbaga (като JSON) и качва `buchnative_backup_*.json.gz`.
Не тарва живите LSM файлове под `LSMPATH` — това не е snapshot, докато
сървърът пише.

| Метод | Път |
|--------|-----|
| GET/PUT | `/v1/system-settings` `{items:[{key,value}]}` |
| POST | `/v1/system-settings/smtp-test` `{to}` |
| POST | `/v1/system-settings/s3-test` `/s3-backup` `/s3-delete` `{s3_key}` |
| GET | `/v1/system-settings/s3-backups` |
| CRUD | `/v1/users`, `/v1/roles` |

`GET /v1/saft/nomenclatures` без `kind` връща списъка номенклатури. С `kind=`
връща `{kind, items, count}` (официални кодове на НАП, без CRUD):
`stock_movements`, `asset_movements`, `tax_regimes`, `payment_methods`,
`invoice_types`, `tax_types`, `tax_codes`, `product_types`, `units`,
`regions`, `accounts`. `search` филтрира по подниз.

## Сканиране

| Метод | Път | Бележка |
|--------|-----|---------|
| POST | `/v1/scans/extract` | `{filename, mime, content_base64, direction: in\|out}` → JSON на фактура с редове |
| POST | `/v1/scans/ubl` | същото тяло, но UBL 2.1 / Peppol BIS (фактура 380 или кредитно 381). Без Mistral. Връща и `vat_exemption_reason`, `payment_method`, `original_invoice_number` |
| GET | `/v1/product-name-mappings?counterpart_id=` | запомнени имена от документи |
| POST | `/v1/product-name-mappings` | `{counterpart_id, items: [{scanned_name, product_id}]}` |

Черновата се записва с обикновения `POST /v1/invoices`. Без ключ PDF extract връща 422.
Модели: OCR `mistral-ocr-latest`, JSON `mistral-small-2603` (Small 4).
UBL (`/v1/scans/ubl`) не иска ключ: XML-ът се чете директно, VATEX отива в основанието за 0% ДДС, а артикулът се връзва по запомнено име или по кода от `SellersItemIdentification`.

# Master Website ↔ Lumbwa Digital AI: Unified OTP Login

## Mahali pa Lumbwa Digital AI
- Master Website inaendelea kuwa lango kuu la huduma na customer panel.
- Menu ya Master ina kiungo **Lumbwa AI**. Kikibonyezwa, mteja ataingia kwenye programu halisi ya Lumbwa Digital AI baada ya SSO.
- Lumbwa Digital AI inabaki programu tofauti kwenye URL yake ya sasa. AI, mazungumzo, oda na database yake havihamishwi kwenda Master Website.

## Login moja
- Lumbwa inaendelea kuwa chanzo cha uthibitishaji wa namba ya simu kupitia eHub OTP.
- Master inatoa session yake ya HttpOnly baada ya kuthibitisha OTP kwa server-to-server exchange.
- Kufungua Lumbwa kutoka Master kunatumia token iliyosainiwa, ya sekunde 60 na inayotumika mara moja.

## Kuhifadhi akaunti za zamani za Master
- Master inaongeza `phone_e164` na `lumbwa_customer_id` kwenye jedwali la customers.
- Namba moja inayolingana itaunganisha akaunti ya zamani bila kubadilisha jina, email, password hash, maombi au historia.
- Akaunti mpya ya Lumbwa itapata customer row ya Master yenye utambulisho wa simu pekee.
- Ikiwa namba ya zamani haipo au inalingana na akaunti zaidi ya moja, mfumo hautabahatisha wala kuunganisha akaunti kimakosa; utaomba ukaguzi wa admin.
- Admin login inaendelea kuwa tofauti.

## Environment variables za server pekee

Master Website:
- `MASTER_SESSION_SECRET` — secret mpya ya kipekee, angalau herufi 32.
- `MASTER_SSO_SHARED_SECRET` — secret ya pamoja na Lumbwa, angalau herufi 32.
- `LUMBWA_AI_BASE_URL=https://lumbwadigital-ai.vercel.app`

Lumbwa Digital AI:
- `MASTER_SSO_SHARED_SECRET` — thamani ileile ya Master.
- `MASTER_WEBSITE_URL=https://jumaa-said-portfolio.vercel.app`

Usitumie prefix `NEXT_PUBLIC_` kwa secrets.

## Migrations
- Master: `db/migrations/20261221_customer_sso_identity.sql`
- Lumbwa: `db/migrations/20261219_master_sso.sql`

Migrations zinajaribiwa kwenye Neon preview branches kwanza. Production databases hazibadilishwi mpaka majaribio ya login, linking, customer requests na admin yathibitishwe.

## Flow
1. Mteja anachagua Akaunti au Lumbwa AI ndani ya Master.
2. Master inampeleka kwenye ukurasa wa akaunti wa Lumbwa.
3. Lumbwa inathibitisha OTP kwa SMS na kutoa code ya muda mfupi, inayotumika mara moja.
4. Master inabadilishana code hiyo kwa njia ya server-to-server na kuunganisha akaunti kwa namba iliyothibitishwa.
5. Master inafungua customer panel au Lumbwa AI kulingana na sehemu aliyochagua.

---
name: carai-q-bonito
description: >
  Gera o conjunto completo de arquivos de um novo destino no site de viagens
  "Carai Que Bonito!" (projeto Docusaurus). Use esta skill sempre que o usuário pedir para
  adicionar um destino, cidade, país ou local turístico ao site, mesmo que ele não mencione
  "skill" ou "Docusaurus" explicitamente. Triggers típicos: "adiciona Lisboa", "cria os
  arquivos para Tokyo", "quero colocar Roma no site", "gera o conteúdo para Paris",
  "novo destino: Porto". A skill gera a ficha da cidade ([cidade].json), as 7 páginas do guia
  e uma página por atração em atracoes/, com conteúdo denso, embasado em fontes e sem emojis.
---

# Carai Que Bonito! — Gerador de destinos

Este guia descreve a estrutura e o estilo atuais do site. Em caso de dúvida, siga um guia já publicado. As referências são `destinos/europa/central/berlim/` (com `AttractionInfo`) e `destinos/europa/central/praga/`.

## Estilo: regra geral

O visual do site é editorial e sóbrio. Vale para todos os arquivos:

- **Sem emojis** em títulos, listas, links, menus ou `_category_.yaml`. A exceção são os campos `flag` e `icon` do JSON: `flag` é a bandeira do país, e `icon` é um campo herdado que a ficha não exibe.
- **Títulos curtos e diretos**, sem negrito (`## Mauerpark`, não `## **Mauerpark**`).
- **Um único `#` por arquivo**, com o nome da seção.
- Português do Brasil em tudo. Nomes originais entre parênteses e em itálico: `## Ponte Carlos (*Karlův Most*)`.

## Fluxo de trabalho

1. **Pesquisar na web** antes de escrever: história, atrações, preços, horários, transporte, câmbio, visto. Priorize sites oficiais de turismo e das próprias atrações, museus e Wikipedia (PT e EN). Preço, horário e regra de reserva saem do site oficial.
2. **Definir o caminho** da cidade na hierarquia de pastas.
3. **Criar os arquivos** na ordem deste guia. Se o pedido for de um arquivo só, gere só aquele.
4. **Rodar `npm run build`**, que regenera o catálogo e falha se houver link quebrado.
5. **Conferir a checklist** no fim deste guia.

## Estrutura de pastas

```
destinos/
└── [continente]/
    ├── _category_.yaml
    ├── index.md
    └── [regiao]/
        ├── _category_.yaml
        ├── index.md
        └── [cidade]/
            ├── [cidade].json      ficha da cidade
            ├── [cidade].md        visão geral      (sidebar_position: 1)
            ├── history.md         História         (2)
            ├── must-to-see.md     Imperdíveis      (3)
            ├── nice-to-see.md     Vale a Visita    (4)
            ├── atracoes/          Atrações         (5)
            │   ├── _category_.yaml
            │   └── [atracao].md   uma por atração
            ├── food.md            Comida           (6)
            ├── curiosities.md     Curiosidades     (7)
            └── tips.md            Dicas            (8)
```

- Slugs em minúsculas, sem acento, com hífen: `foz-do-iguacu`, `el-calafate`.
- `[cidade].json` e `[cidade].md` têm **exatamente o nome da pasta**. É assim que o catálogo e o menu encontram a cidade.
- Continentes existentes: `europa` (regiões `central`, `oriental`) e `americas` (regiões `brasil`, `cone-sul`). Reaproveite antes de criar. Exemplo: Buenos Aires fica em `destinos/americas/cone-sul/buenos-aires/`.

### Região ou continente novo

`_category_.yaml`:

```yaml
label: '[Nome da região]'
position: [número]
```

`index.md`:

```markdown
---
title: [Nome da região]
sidebar_position: 1
---

# [Nome da região]

[Uma frase sobre a região.]

import DocCardList from '@theme/DocCardList';

<DocCardList />
```

Continente novo também entra no menu do topo, em `docusaurus.config.ts` (`navbar.items`).

## Arquivos

### 1. `[cidade].json` — ficha da cidade

Alimenta a ficha no topo do guia (`CityCard`), o catálogo e o mapa da home.

```json
{
  "name": "[Cidade]",
  "country": "[País]",
  "flag": "[bandeira do país]",
  "isoCode": "[código numérico ISO 3166-1, com 3 dígitos, ex: 276]",
  "coordinates": { "lat": 52.52, "lng": 13.405 },
  "tagline": "[Uma frase direta e concreta sobre a cidade]",
  "heroImage": "[URL da foto principal]",
  "currency": "[símbolo da moeda, ex: €]",
  "stayDays": "[intervalo, ex: 3–5]",
  "stats": [
    { "id": "populacao", "label": "População", "value": "[valor]" },
    { "id": "area", "label": "Área", "value": "[X km²]" },
    { "id": "idioma", "label": "Idioma", "value": "[idioma]" },
    { "id": "moeda", "label": "Moeda", "value": "[nome (símbolo)]", "sub": "1 [SIGLA] ≈ R$ [valor]" },
    { "id": "fuso", "label": "Fuso horário", "value": "UTC[±X]", "sub": "[diferença para Brasília]" },
    { "id": "aeroporto", "label": "Aeroporto", "value": "[IATA]", "sub": "[nome do aeroporto]" }
  ],
  "weather": {
    "current": { "season": "[estação]", "temp": "[X °C]" },
    "seasons": [
      { "name": "Primavera", "icon": "", "temp": "[X–Y °C]", "desc": "[descrição curta]" },
      { "name": "Verão", "icon": "", "temp": "[X–Y °C]", "desc": "[descrição curta]" },
      { "name": "Outono", "icon": "", "temp": "[X–Y °C]", "desc": "[descrição curta]" },
      { "name": "Inverno", "icon": "", "temp": "[X–Y °C]", "desc": "[descrição curta]" }
    ]
  },
  "idealMonths": [4, 5, 6],
  "costs": {
    "budget": 80,
    "mid": 150,
    "comfort": 300,
    "note": "Valores em [SIGLA] por pessoa/dia, incluindo hospedagem, alimentação e transporte local."
  },
  "tips": [
    { "icon": "", "text": "[dica prática, com <strong>termo-chave</strong>]" }
  ]
}
```

- `isoCode` e `coordinates` são obrigatórios: sem eles a cidade não aparece direito no mapa.
- `tagline`: um fato, não um slogan. Bom exemplo: "Buda e Peste, uma de cada lado do Danúbio, viraram uma cidade só em 1873."
- `heroImage`: prefira o Wikimedia Commons. Foto copiada do link de outro site pode sumir.
- `idealMonths`: 1 é janeiro, 12 é dezembro.
- `costs`: números puros, na moeda de `currency`.
- `tips`: 5 dicas. O campo `text` aceita `<strong>`.

### 2. `[cidade].md` — visão geral

```markdown
---
sidebar_position: 1
---

# [Cidade]

import CityCard from '@site/src/components/DestinyCard';
import [cidade] from './[cidade].json';

<CityCard city={[cidade]} />

> **Em poucas palavras:** [2–3 frases com a essência do lugar.]

[Introdução: 3–4 parágrafos com voz autoral. Atmosfera, contradições, por que vale ir.]

## Resumo histórico

[2–3 parágrafos que levam à página de história.]

→ [Leia a história completa](./history.md)

## O que não perder

- [Imperdíveis](./must-to-see.md) — [principais atrações]
- [Vale a Visita](./nice-to-see.md) — [principais atrações]

## Para entrar no clima

**Filmes:** [filmes ambientados no lugar]

**Séries:** [séries]

**Livros:** [livros]

**Músicas:** [artistas ou álbuns]

---

*Fontes: [Nome](https://url); [Nome](https://url)*
```

- No `import`, o nome da variável não leva hífen: `import elCalafate from './el-calafate.json'`.
- A primeira imagem do arquivo vira a foto do catálogo. Sem imagem, o catálogo usa `heroImage`. Foto local fica em `static/img/` e entra como `![Praga](/img/prague_hero.png)`.
- Barra de seções, "Mais na Europa" e anterior/próxima são automáticos. Não escreva esses links à mão.

### 3. `history.md` — História

```markdown
---
sidebar_position: 2
---

# História

> **Resumo:** [2–3 frases com o arco histórico.]

## [Período ou era]

[2–3 parágrafos com datas, personagens e contexto.]

## O país por trás da cidade

[1–2 parágrafos de contexto nacional.]

---

*Fontes: ...*
```

Narre como história, não como linha do tempo. Ligue o passado ao que o viajante vê hoje e cite lugares que ele pode visitar.

### 4. `must-to-see.md` e `nice-to-see.md` — listas de atrações

São **listas de resumos**. O texto completo fica na página de cada atração. São de 4 a 6 atrações por arquivo; cidades grandes podem ter mais.

```markdown
---
sidebar_position: 3
---

# Imperdíveis

> **Resumo:** [1–3 frases sobre o conjunto.]

## [Atração] (*[Nome original]*)

<AttractionInfo paid={true} price="€15" reservation={true} reservationLink="site.com" reservationUrl="https://site.com" duration="1–2h" note="Fechado às segundas" />

![Nome da atração](https://url-da-imagem)

[Um parágrafo: o que é e por que importa.]

[Ver detalhes, história e informações completas de [Atração]](./atracoes/[atracao].md)

---
```

Em `nice-to-see.md`, use `sidebar_position: 4` e o título `# Vale a Visita`.

`AttractionInfo` não precisa de `import`. Todos os campos são opcionais, então informe só o que foi confirmado no site oficial. Use `paid={false}` para entrada gratuita.

### 5. `atracoes/` — uma página por atração

Toda atração das duas listas tem a sua página. O nome do arquivo é o slug do nome sem os parênteses: `Ponte Carlos (*Karlův Most*)` vira `ponte-carlos.md`.

`atracoes/_category_.yaml`:

```yaml
label: 'Atrações'
collapsed: true
position: 5
link:
  type: generated-index
  slug: /[continente]/[regiao]/[cidade]/atracoes
  title: 'Atrações de [Cidade]'
  description: 'Cada atração com o que esperar, quanto custa, se precisa reservar e quanto tempo leva a visita.'
```

`atracoes/[atracao].md`:

```markdown
---
title: [Atração] (*[Nome original]*)
sidebar_label: [Atração]
---

# [Atração] (*[Nome original]*)

<AttractionInfo ... />

[2–4 parágrafos: história, por que importa, o que esperar, melhor horário, detalhe que pouca gente sabe.]

![Nome da atração](https://url-da-imagem)

[Fotos no Google Maps](https://www.google.com/maps/search/Nome+da+Atracao+Cidade)

---

[← Voltar para Imperdíveis](../must-to-see.md)
```

- O link de volta aponta para a lista de origem: `[← Voltar para Vale a Visita](../nice-to-see.md)` quando for o caso.
- Repita os mesmos dados de `AttractionInfo` na lista e na página.
- Aviso importante, como reserva obrigatória, vai num bloco `:::tip`.

**Não rode `scripts/generate-attractions.mjs`.** Ele é da migração antiga e reprocessa todas as cidades: troca o texto completo das páginas de atração pelo resumo das listas e recoloca emojis nos links. Crie as páginas à mão.

### 6. `food.md` — Comida

```markdown
---
sidebar_position: 6
---

# Comida

> **Resumo:** [1–2 frases sobre a identidade da cozinha local.]

- **[Prato] ([nome original]):** [2–4 frases: o que é, de onde vem, onde ou quando se come.]

---

*Fontes: ...*
```

De 5 a 8 itens, entre pratos, doces e bebidas.

### 7. `curiosities.md` — Curiosidades

```markdown
---
sidebar_position: 7
---

# Curiosidades

> **Resumo:** [1–2 frases sobre o tipo de surpresa que a cidade guarda.]

- **[Título]:** [2–4 frases com números, datas e nomes reais.]

---

*Fontes: ...*
```

Cerca de 10 itens verificáveis e de temas variados. Inclua dois ou três que o viajante possa conferir no local. Lenda só entra identificada como lenda.

### 8. `tips.md` — Dicas

```markdown
---
sidebar_position: 8
pagination_label: Dicas de [Cidade]
---

# Dicas

> **Resumo:** [1–2 frases com o que mais faz diferença para quem chega pela primeira vez.]

## Chegando e se locomovendo

## Melhor época para visitar

## Dinheiro e pagamentos

## Idioma

## Segurança

## Conectividade

## Cultura e etiqueta

---

*Fontes: ...*
```

Dê valores em moeda local com a referência em reais. Em destino internacional, diga se brasileiro precisa de visto. Acrescente seções próprias do lugar quando fizer sentido, como documentos de fronteira em Foz do Iguaçu.

## Guia comparativo (só Europa)

`destinos/europa/guia-comparativo.md` compara as atrações das cidades europeias. Para incluir uma cidade nova, acrescente os dados em `src/components/CompareTable/data.json`, a cidade na lista `CITIES` de `src/components/CompareTable/index.tsx` e o nome dela no texto da página.

## Tom e voz

- **Entusiasmado, mas culto:** nem folheto turístico, nem tese.
- **Específico:** um detalhe concreto vale mais que um adjetivo.
- **Humano:** um amigo viajado contando.

Evite "a cidade é famosa por...", "não deixe de visitar...", "imperdível para os turistas...". Prefira contexto: por que aquilo existe e o que significa para quem vive lá.

## Checklist

- [ ] `[cidade].json` completo, com `isoCode` e `coordinates`, e com o mesmo nome da pasta
- [ ] As 7 páginas criadas, com o `sidebar_position` certo
- [ ] Uma página em `atracoes/` para cada atração das duas listas, mais o `_category_.yaml`
- [ ] `_category_.yaml` e `index.md` na região, se ela for nova
- [ ] Nenhum emoji em arquivos `.md` ou `.yaml`
- [ ] Bloco `> **Resumo:**` no topo de cada seção (`> **Em poucas palavras:**` na visão geral)
- [ ] Fontes com link no fim de `[cidade].md`, `history.md`, `food.md`, `curiosities.md` e `tips.md`
- [ ] Links internos terminam em `.md`
- [ ] Preços, horários e reservas conferidos no site oficial
- [ ] `npm run build` sem erros, com o `src/data/catalogueData.ts` regenerado incluído no commit

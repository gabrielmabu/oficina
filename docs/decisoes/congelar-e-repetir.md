# Congelar e repetir (esboço)

Ideia tirada do `weft freeze` / `weft run` / `weft diff` (WeaveMindAI/weft): o caso que deu certo vira prova, e
cada mudança depois diz **campo por campo** o que mexeu nele.

- Os casos moram em `test/congelados/<nome>.json`: os passos de API e a resposta aceita de cada um.
- `node loop/cli.js repetir --ver <nome>` mostra o que sai. Está certo? `node loop/cli.js congelar <nome>` aceita.
- `node loop/cli.js repetir` entrou no `verificar`: se uma resposta mudar, fica vermelho e mostra o antes → depois.
  Foi de propósito? Congele de novo e o diff do `.json` vai no commit.
- `criada_em`, `atualizada_em` e `codigo` ficam fora da comparação (`congelar.ignorar`), porque mudam a cada execução.
  O código também some de dentro do link de aprovação e do WhatsApp, e o endereço do app vira `{base}`: o resto do
  link continua sendo comparado.
- Os casos foram congelados primeiro sobre o código de antes das rodadas 19 a 22. Ao juntar com a `main`, o `repetir`
  mostrou só campos novos (pagamento, fotos, entrada, WhatsApp) e IDs deslocados (a demonstração ganhou OS); nenhum
  total, frase de erro ou status mudou. Por isso foram congelados de novo sobre a `main`.

## O que a primeira leitura dos casos achou

1. **Defeito, consertado:** `km: "muito"` abria a OS com 0 km (`Number("")` dá 0). Agora volta a frase da
   quilometragem. Tem teste em `test/os.test.js`.
2. **Pergunta pro dono:** a mesma placa com **outro nome** troca o nome do cliente em **todas** as OS daquele carro,
   inclusive nas antigas (caso `cliente-que-volta`, passo 4: a OS 1 também vira "Mariana S. Costa"). Se o carro foi
   vendido, o histórico do dono anterior some. É assim que deve ser?
3. **Pergunta pro dono:** uma OS vai de "Em orçamento" direto pra "Entregue", sem item nenhum (caso
   `entradas-erradas`, passo 14). Pode?
4. **Detalhe:** o nome cortado em 80 letras pode terminar no meio de uma palavra ("… da Silva da").

Os casos congelados guardam o comportamento de **hoje** nos itens 2 a 4. Se o dono decidir mudar algum deles, o
`repetir` vai acusar, e aí é só congelar de novo.

## Ainda não cobre

- O pátio (`GET /api/os`): ele ordena pela hora da última mudança, então duas mudanças no mesmo milissegundo podem
  trocar de lugar entre uma execução e outra. Congelar ele hoje daria falso alarme.
- Telas: os prints da evolução já fazem esse papel. Os casos congelados olham só a API.

window.OVERPASS_BANK_READY = true;
/* ============================================================================
   OPERAÇÃO OVERPASS — Banco de Questões Curado (9º Ano · Fev–Set + Bônus D10)
   Fonte única (SSOT): lido diretamente pelo Frontend e por Code.gs via marcadores.
   ============================================================================ */
const OVERPASS_BANK = /*BANK_JSON_START*/{
  "episodios": [
    {
      "numero": 1,
      "titulo": "Ignição do Reator",
      "periodo": "Fev–Mar",
      "foco": "Potenciação em ℝ, Radiciação e Notação Científica",
      "bossNome": "KRONOS-10",
      "bossTitulo": "Colosso de Pulso",
      "baseHpPorAluno": 360
    },
    {
      "numero": 2,
      "titulo": "Quebra de Criptografia",
      "periodo": "Mar–Abr",
      "foco": "Linguagem Algébrica, Produtos Notáveis, Fatoração e Frações Algébricas",
      "bossNome": "CIPHER-X",
      "bossTitulo": "Tecelão de Código",
      "baseHpPorAluno": 360
    },
    {
      "numero": 3,
      "titulo": "O Núcleo Parabólico",
      "periodo": "Mai–Jun",
      "foco": "Equação do 2º Grau (Bhaskara, Δ, Soma/Produto) e Sistemas 1º/2º Grau",
      "bossNome": "PARÁBOLA-ZERO",
      "bossTitulo": "Leviatã Quadrático",
      "baseHpPorAluno": 380
    },
    {
      "numero": 4,
      "titulo": "Radar de Coordenadas",
      "periodo": "Mai, Jul–Set",
      "foco": "Conceito de Função, Plano Cartesiano, Variação e Tabelas/Gráficos",
      "bossNome": "VETOR-OMEGA",
      "bossTitulo": "Sentinela Cartesiana",
      "baseHpPorAluno": 380
    },
    {
      "numero": 5,
      "titulo": "Domo Estrutural",
      "periodo": "Abr, Ago–Set",
      "foco": "Planificações 3D (D02), Quadriláteros (D04), Polígonos (D15) e Área × Perímetro (D12)",
      "bossNome": "PRISMA-V",
      "bossTitulo": "Guardião Poliedral",
      "baseHpPorAluno": 380
    },
    {
      "numero": 6,
      "titulo": "O Portal Setor Médio (Finale)",
      "periodo": "Síntese Fev–Set + Bônus D10",
      "foco": "Boss Rush Integrador + Fase Secreta de Teorema de Pitágoras (D10)",
      "bossNome": "NEXUS-SATURNO",
      "bossTitulo": "Arquiteto da Muralha",
      "baseHpPorAluno": 420
    }
  ],
  "travasBinarias": [
    {
      "id": "B1_1",
      "episodio": 1,
      "titulo": "Frequência Exponencial",
      "pistaAlfa": "FRAGMENTO ALFA: O pulso primário vale A = 2⁵ ÷ 2².",
      "pistaBeta": "FRAGMENTO BETA: O radical estabilizador vale B = √49. Digite o código A + B.",
      "resposta": "15",
      "explicacao": "2⁵ ÷ 2² = 2³ = 8 e √49 = 7. Logo, 8 + 7 = 15."
    },
    {
      "id": "B1_2",
      "episodio": 1,
      "titulo": "Escala de Ignição",
      "pistaAlfa": "FRAGMENTO ALFA: Na notação científica 620 000 = 6,2 × 10ⁿ, descubra o expoente n.",
      "pistaBeta": "FRAGMENTO BETA: Na simplificação √32 = k√2, descubra k. Digite o produto n × k.",
      "resposta": "20",
      "explicacao": "620 000 = 6,2 × 10⁵ (n = 5) e √32 = 4√2 (k = 4). Logo, 5 × 4 = 20."
    },
    {
      "id": "B2_1",
      "episodio": 2,
      "titulo": "Chave de Expansão",
      "pistaAlfa": "FRAGMENTO ALFA: Em (x + 4)² = x² + M·x + 16, encontre o coeficiente M.",
      "pistaBeta": "FRAGMENTO BETA: Em x² - 36 = (x + N)(x - N), com N > 0, encontre N. Digite M + N.",
      "resposta": "14",
      "explicacao": "(x + 4)² = x² + 8x + 16 (M = 8) e x² - 36 = (x+6)(x-6) (N = 6). Soma = 14."
    },
    {
      "id": "B2_2",
      "episodio": 2,
      "titulo": "Diferença de Quadrados",
      "pistaAlfa": "FRAGMENTO ALFA: Sabe-se que a + b = 12.",
      "pistaBeta": "FRAGMENTO BETA: Sabe-se que a - b = 5. Calcule o valor de a² - b².",
      "resposta": "60",
      "explicacao": "Pelo produto notável, a² - b² = (a + b)(a - b) = 12 × 5 = 60."
    },
    {
      "id": "B3_1",
      "episodio": 3,
      "titulo": "Raízes do Núcleo",
      "pistaAlfa": "FRAGMENTO ALFA: As duas raízes positivas do código têm soma S = 11.",
      "pistaBeta": "FRAGMENTO BETA: O produto dessas mesmas duas raízes é P = 28. Digite a MAIOR raiz.",
      "resposta": "7",
      "explicacao": "Os números com soma 11 e produto 28 são 4 e 7. A maior raiz é 7."
    },
    {
      "id": "B3_2",
      "episodio": 3,
      "titulo": "Sincronia Linear",
      "pistaAlfa": "FRAGMENTO ALFA: A primeira equação do sistema é x + y = 15.",
      "pistaBeta": "FRAGMENTO BETA: A segunda equação do sistema é x - y = 3. Digite o valor de x.",
      "resposta": "9",
      "explicacao": "Somando as equações: 2x = 18 ⇒ x = 9."
    },
    {
      "id": "B4_1",
      "episodio": 4,
      "titulo": "Máquina de Sinal",
      "pistaAlfa": "FRAGMENTO ALFA: A lei de formação do radar é f(x) = 4x - 5.",
      "pistaBeta": "FRAGMENTO BETA: O pulso entra no radar com x = 6. Digite o valor de saída f(6).",
      "resposta": "19",
      "explicacao": "Substituindo x = 6: f(6) = 4(6) - 5 = 24 - 5 = 19."
    },
    {
      "id": "B4_2",
      "episodio": 4,
      "titulo": "Rota Cartesiana",
      "pistaAlfa": "FRAGMENTO ALFA: Uma reta tem lei y = 2x + b e queremos y quando x = 3.",
      "pistaBeta": "FRAGMENTO BETA: A reta corta o eixo y no ponto (0, 5), logo b = 5. Digite o valor de y.",
      "resposta": "11",
      "explicacao": "Com b = 5 e x = 3: y = 2(3) + 5 = 11."
    },
    {
      "id": "B5_1",
      "episodio": 5,
      "titulo": "Ângulo do Domo",
      "pistaAlfa": "FRAGMENTO ALFA: A placa do portal é um pentágono regular (soma dos ângulos internos = 540°).",
      "pistaBeta": "FRAGMENTO BETA: Divida a soma interna pelo número de lados (n = 5) para achar 1 ângulo interno (só o número).",
      "resposta": "108",
      "explicacao": "540° ÷ 5 = 108° em cada ângulo interno do pentágono regular."
    },
    {
      "id": "B5_2",
      "episodio": 5,
      "titulo": "Superfície Blindada",
      "pistaAlfa": "FRAGMENTO ALFA: A comporta retangular tem base b = 11 m.",
      "pistaBeta": "FRAGMENTO BETA: A altura da comporta é h = 6 m. Digite a ÁREA em m² (só o número).",
      "resposta": "66",
      "explicacao": "Área do retângulo = base × altura = 11 × 6 = 66 m²."
    },
    {
      "id": "B6_1",
      "episodio": 6,
      "titulo": "Selo Econômico-Geométrico",
      "pistaAlfa": "FRAGMENTO ALFA: Um módulo de 200 créditos recebeu desconto de 25%, virando o valor V.",
      "pistaBeta": "FRAGMENTO BETA: Divida V pelo número de vértices de um pentágono (5). Digite o código.",
      "resposta": "30",
      "explicacao": "25% de 200 = 50, logo V = 150. Dividindo por 5 vértices: 150 ÷ 5 = 30."
    },
    {
      "id": "B6_2",
      "episodio": 6,
      "titulo": "Chave Pitagórica Final",
      "pistaAlfa": "FRAGMENTO ALFA: No triângulo retângulo do Portal, um cateto mede a = 9 m.",
      "pistaBeta": "FRAGMENTO BETA: O outro cateto mede b = 12 m. Calcule a hipotenusa c (a² + b² = c²).",
      "resposta": "15",
      "explicacao": "c² = 9² + 12² = 81 + 144 = 225 ⇒ c = √225 = 15 m."
    }
  ],
  "questoes": [
    {
      "id": "E1Q01",
      "episodio": 1,
      "faseBoss": 1,
      "topico": "Potenciação e Sinais",
      "descritor": "EF09MA03",
      "dificuldade": 1,
      "enunciado": "Qual é o valor exato da expressão numérica  -5² + (-5)² ?",
      "alternativas": ["0", "50", "-50", "25"],
      "correta": 0,
      "dica": "Sem parênteses, o sinal de menos fica fora da potência: -5² = -(5×5) = -25.",
      "explicacao": "-5² = -25 e (-5)² = +25. Somando os dois resultados: -25 + 25 = 0."
    },
    {
      "id": "E1Q02",
      "episodio": 1,
      "faseBoss": 1,
      "topico": "Expoente Negativo",
      "descritor": "EF09MA03",
      "dificuldade": 1,
      "enunciado": "Ao transformar a potência 2⁻³ em fração irredutível, obtemos:",
      "alternativas": ["-6", "-1/8", "1/8", "1/6"],
      "correta": 2,
      "dica": "Expoente negativo inverte a base e torna o expoente positivo: a⁻ⁿ = 1 / aⁿ.",
      "explicacao": "2⁻³ = 1 / 2³ = 1 / 8. O sinal do expoente inverte a fração, não deixa o número negativo."
    },
    {
      "id": "E1Q03",
      "episodio": 1,
      "faseBoss": 1,
      "topico": "Propriedades de Potência",
      "descritor": "EF09MA03",
      "dificuldade": 1,
      "enunciado": "Simplificando a expressão (3⁵ · 3⁻²) ÷ 3², qual resultado é obtido?",
      "alternativas": ["1", "3", "9", "27"],
      "correta": 1,
      "dica": "Na multiplicação de mesma base soma-se expoentes; na divisão, subtrai-se.",
      "explicacao": "3⁵ · 3⁻² = 3³. Em seguida, 3³ ÷ 3² = 3¹ = 3."
    },
    {
      "id": "E1Q04",
      "episodio": 1,
      "faseBoss": 1,
      "topico": "Potência de Potência",
      "descritor": "EF09MA03",
      "dificuldade": 2,
      "enunciado": "Qual é o valor de (2³)² · 2⁻⁴ ?",
      "alternativas": ["2", "4", "8", "16"],
      "correta": 1,
      "dica": "Em potência de potência (aᵐ)ⁿ, multiplique os expoentes: 3 × 2 = 6.",
      "explicacao": "(2³)² = 2⁶. Depois, 2⁶ · 2⁻⁴ = 2² = 4."
    },
    {
      "id": "E1Q05",
      "episodio": 1,
      "faseBoss": 1,
      "topico": "Expoente Zero e Inverso",
      "descritor": "EF09MA03",
      "dificuldade": 1,
      "enunciado": "Qual é o resultado da expressão  7⁰ + 5⁻¹ · 5 ?",
      "alternativas": ["1", "2", "6", "8"],
      "correta": 1,
      "dica": "Todo número não nulo elevado a zero vale 1, e 5⁻¹ · 5¹ = 5⁰.",
      "explicacao": "7⁰ = 1 e 5⁻¹ · 5¹ = 5⁰ = 1. Logo, 1 + 1 = 2."
    },
    {
      "id": "E1Q06",
      "episodio": 1,
      "faseBoss": 2,
      "topico": "Expoente Fracionário",
      "descritor": "EF09MA03",
      "dificuldade": 2,
      "enunciado": "Usando a relação entre potência e radiciação, quanto vale 8^(2/3) ?",
      "alternativas": ["2", "4", "16", "64"],
      "correta": 1,
      "dica": "O denominador 3 vira o índice da raiz cúbica: ³√(8²) = (³√8)².",
      "explicacao": "³√8 = 2. Elevando ao quadrado: 2² = 4."
    },
    {
      "id": "E1Q07",
      "episodio": 1,
      "faseBoss": 1,
      "topico": "Simplificação de Radicais",
      "descritor": "EF09MA03",
      "dificuldade": 1,
      "enunciado": "Qual é a forma simplificada do radical √50 ?",
      "alternativas": ["2√5", "5√2", "25√2", "10√5"],
      "correta": 1,
      "dica": "Fatore 50 como um quadrado perfeito vezes outro número: 50 = 25 × 2.",
      "explicacao": "√50 = √(25 × 2) = √25 · √2 = 5√2."
    },
    {
      "id": "E1Q08",
      "episodio": 1,
      "faseBoss": 2,
      "topico": "Operações com Radicais",
      "descritor": "EF09MA03",
      "dificuldade": 2,
      "enunciado": "Efetuando a subtração √75 - √12, obtemos:",
      "alternativas": ["√63", "3√3", "5√3", "7√3"],
      "correta": 1,
      "dica": "Simplifique cada raiz primeiro: 75 = 25×3 e 12 = 4×3.",
      "explicacao": "√75 = 5√3 e √12 = 2√3. Subtraindo radicais semelhantes: 5√3 - 2√3 = 3√3."
    },
    {
      "id": "E1Q09",
      "episodio": 1,
      "faseBoss": 2,
      "topico": "Adição de Radicais",
      "descritor": "EF09MA03",
      "dificuldade": 2,
      "enunciado": "Qual é o resultado da soma √18 + √8 ?",
      "alternativas": ["√26", "4√2", "5√2", "6√2"],
      "correta": 2,
      "dica": "Não some os radicandos diretamente! Simplifique √18 = 3√2 e √8 = 2√2.",
      "explicacao": "√18 = 3√2 e √8 = 2√2. Logo, 3√2 + 2√2 = 5√2."
    },
    {
      "id": "E1Q10",
      "episodio": 1,
      "faseBoss": 2,
      "topico": "Divisão de Radicais",
      "descritor": "EF09MA03",
      "dificuldade": 2,
      "enunciado": "Quanto vale o quociente √48 ÷ √3 ?",
      "alternativas": ["4", "8", "16", "4√3"],
      "correta": 0,
      "dica": "Como os índices são iguais, junte na mesma raiz: √(48 ÷ 3).",
      "explicacao": "√(48 ÷ 3) = √16 = 4."
    },
    {
      "id": "E1Q11",
      "episodio": 1,
      "faseBoss": 1,
      "topico": "Notação Científica (Micro)",
      "descritor": "EF09MA04",
      "dificuldade": 1,
      "enunciado": "Um microcircuito mede 0,00045 m. Em notação científica, essa medida é:",
      "alternativas": ["4,5 × 10⁻⁴ m", "4,5 × 10⁴ m", "45 × 10⁻⁵ m", "0,45 × 10⁻³ m"],
      "correta": 0,
      "dica": "A mantissa precisa ficar entre 1 e 10 (1 ≤ a < 10). Conte quantas casas a vírgula andou à direita.",
      "explicacao": "A vírgula desloca 4 casas para a direita até 4,5; número menor que 1 gera expoente negativo: 4,5 × 10⁻⁴."
    },
    {
      "id": "E1Q12",
      "episodio": 1,
      "faseBoss": 1,
      "topico": "Notação Científica (Macro)",
      "descritor": "EF09MA04",
      "dificuldade": 1,
      "enunciado": "A distância média da Terra à Lua é 384 000 km. Em notação científica, escrevemos:",
      "alternativas": ["38,4 × 10⁴ km", "3,84 × 10⁵ km", "3,84 × 10⁶ km", "3,84 × 10⁻⁵ km"],
      "correta": 1,
      "dica": "Deixe apenas 1 algarismo não nulo antes da vírgula (3,84) e conte as casas até o final.",
      "explicacao": "384 000 = 3,84 × 100 000 = 3,84 × 10⁵ km."
    },
    {
      "id": "E1Q13",
      "episodio": 1,
      "faseBoss": 2,
      "topico": "Multiplicação em Notação Científica",
      "descritor": "EF09MA04",
      "dificuldade": 2,
      "enunciado": "O produto (2 × 10⁴) · (3,5 × 10³) em notação científica resulta em:",
      "alternativas": ["7 × 10⁷", "7 × 10¹²", "5,5 × 10⁷", "7 × 10¹"],
      "correta": 0,
      "dica": "Multiplique os coeficientes (2 × 3,5) e some os expoentes da base 10 (4 + 3).",
      "explicacao": "2 × 3,5 = 7 e 10⁴ · 10³ = 10⁷. Resultado: 7 × 10⁷."
    },
    {
      "id": "E1Q14",
      "episodio": 1,
      "faseBoss": 2,
      "topico": "Divisão em Notação Científica",
      "descritor": "EF09MA04",
      "dificuldade": 2,
      "enunciado": "Qual é o resultado da divisão (8 × 10⁹) ÷ (2 × 10⁴) ?",
      "alternativas": ["4 × 10⁵", "4 × 10¹³", "6 × 10⁵", "4 × 10⁻⁵"],
      "correta": 0,
      "dica": "Divida os números (8 ÷ 2) e subtraia os expoentes (9 - 4).",
      "explicacao": "8 ÷ 2 = 4 e 10⁹ ÷ 10⁴ = 10⁵. Logo, 4 × 10⁵."
    },
    {
      "id": "E1Q15",
      "episodio": 1,
      "faseBoss": 2,
      "topico": "Ajuste de Notação Científica",
      "descritor": "EF09MA04",
      "dificuldade": 3,
      "enunciado": "Calcule (4 × 10⁻³) · (5 × 10⁷) e ajuste para a notação científica padrão:",
      "alternativas": ["20 × 10⁴", "2 × 10⁵", "2 × 10³", "9 × 10⁴"],
      "correta": 1,
      "dica": "4 × 5 = 20 e 10⁻³ · 10⁷ = 10⁴. Como 20 ≥ 10, reescreva 20 = 2 × 10¹.",
      "explicacao": "20 × 10⁴ = (2 × 10¹) × 10⁴ = 2 × 10⁵."
    },

    {
      "id": "E2Q01",
      "episodio": 2,
      "faseBoss": 1,
      "topico": "Tradução Português → Álgebra",
      "descritor": "EF07MA13",
      "dificuldade": 1,
      "enunciado": "Qual expressão algébrica traduz corretamente 'o dobro de um número x, diminuído de sua terça parte'?",
      "alternativas": ["2x - x/3", "x² - 3x", "2(x - 3)", "x/2 - x/3"],
      "correta": 0,
      "dica": "'Dobro de x' é 2x; 'terça parte de x' é x/3; 'diminuído de' indica subtração.",
      "explicacao": "Dobro (2x) menos terça parte (x/3) resulta em 2x - x/3."
    },
    {
      "id": "E2Q02",
      "episodio": 2,
      "faseBoss": 1,
      "topico": "Expressões Algébricas e Perímetro",
      "descritor": "EF07MA13",
      "dificuldade": 1,
      "enunciado": "Um módulo retangular tem lados medindo (2x + 1) e (x + 4). Qual expressão representa seu perímetro?",
      "alternativas": ["3x + 5", "6x + 10", "2x² + 4", "6x + 5"],
      "correta": 1,
      "dica": "Perímetro é a soma dos 4 lados: 2·(2x + 1) + 2·(x + 4).",
      "explicacao": "(2x + 1) + (x + 4) = 3x + 5. Multiplicando por 2: 6x + 10."
    },
    {
      "id": "E2Q03",
      "episodio": 2,
      "faseBoss": 1,
      "topico": "Quadrado da Soma",
      "descritor": "EF09MA09",
      "dificuldade": 1,
      "enunciado": "Desenvolvendo o produto notável (x + 5)², obtemos:",
      "alternativas": ["x² + 25", "x² + 5x + 25", "x² + 10x + 25", "2x² + 10x + 25"],
      "correta": 2,
      "dica": "Cuidado com a armadilha! (a + b)² = a² + 2ab + b² (não esqueça o termo central 2ab).",
      "explicacao": "Quadrado do 1º (x²) + 2 vezes o 1º pelo 2º (10x) + quadrado do 2º (25)."
    },
    {
      "id": "E2Q04",
      "episodio": 2,
      "faseBoss": 1,
      "topico": "Quadrado da Diferença",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Qual é o desenvolvimento correto de (2x - 3)² ?",
      "alternativas": ["4x² - 9", "4x² - 12x + 9", "4x² - 6x + 9", "2x² - 12x - 9"],
      "correta": 1,
      "dica": "(a - b)² = a² - 2ab + b². Note que (-3)² é positivo (+9)!",
      "explicacao": "(2x)² - 2(2x)(3) + 3² = 4x² - 12x + 9."
    },
    {
      "id": "E2Q05",
      "episodio": 2,
      "faseBoss": 1,
      "topico": "Produto da Soma pela Diferença",
      "descritor": "EF09MA09",
      "dificuldade": 1,
      "enunciado": "Qual polinômio é equivalente ao produto (x + 7)(x - 7) ?",
      "alternativas": ["x² - 14x + 49", "x² + 49", "x² - 49", "x² - 14"],
      "correta": 2,
      "dica": "No produto da soma pela diferença (a+b)(a-b), os termos centrais se anulam: a² - b².",
      "explicacao": "(x + 7)(x - 7) = x² - 7x + 7x - 49 = x² - 49."
    },
    {
      "id": "E2Q06",
      "episodio": 2,
      "faseBoss": 2,
      "topico": "Área Polinomial",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Uma sala quadrada de lado x metros foi ampliada em 3 m em cada dimensão. Quanto a área AUMENTOU?",
      "alternativas": ["9 m²", "6x + 9 m²", "x² + 9 m²", "3x + 9 m²"],
      "correta": 1,
      "dica": "Calcule a nova área (x + 3)² e subtraia a área antiga x².",
      "explicacao": "(x + 3)² - x² = (x² + 6x + 9) - x² = 6x + 9 m²."
    },
    {
      "id": "E2Q07",
      "episodio": 2,
      "faseBoss": 2,
      "topico": "Cálculo Rápido com Produtos Notáveis",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Usando a fatoração da diferença de quadrados, quanto vale 101² - 99² ?",
      "alternativas": ["4", "200", "400", "202"],
      "correta": 2,
      "dica": "Use a² - b² = (a + b)(a - b) com a = 101 e b = 99.",
      "explicacao": "(101 + 99) · (101 - 99) = 200 · 2 = 400."
    },
    {
      "id": "E2Q08",
      "episodio": 2,
      "faseBoss": 1,
      "topico": "Fator Comum em Evidência",
      "descritor": "EF09MA09",
      "dificuldade": 1,
      "enunciado": "Colocando o maior fator comum em evidência na expressão 6x² + 9x, temos:",
      "alternativas": ["3x(2x + 3)", "6x(x + 3)", "3(2x² + 9x)", "x(6x + 9)"],
      "correta": 0,
      "dica": "O MDC de 6 e 9 é 3; a letra comum de menor expoente é x. Fator comum: 3x.",
      "explicacao": "6x² ÷ 3x = 2x e 9x ÷ 3x = 3. Portanto: 3x(2x + 3)."
    },
    {
      "id": "E2Q09",
      "episodio": 2,
      "faseBoss": 2,
      "topico": "Fatoração por Agrupamento",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Fatorando o polinômio ax + ay + 2x + 2y por agrupamento, obtemos:",
      "alternativas": ["(a + 2)(x + y)", "(a + x)(2 + y)", "2a(x + y)", "(a + y)(x + 2)"],
      "correta": 0,
      "dica": "Agrupe os dois primeiros termos a(x+y) e os dois últimos 2(x+y).",
      "explicacao": "a(x + y) + 2(x + y) = (x + y)(a + 2)."
    },
    {
      "id": "E2Q10",
      "episodio": 2,
      "faseBoss": 2,
      "topico": "Trinômio Quadrado Perfeito (TQP)",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Qual é a forma fatorada do trinômio quadrado perfeito x² - 10x + 25 ?",
      "alternativas": ["(x + 5)²", "(x - 5)²", "(x - 5)(x + 5)", "(x - 10)²"],
      "correta": 1,
      "dica": "Extraia as raízes das pontas (x e 5) e preserve o sinal do termo central (-10x).",
      "explicacao": "√x² = x, √25 = 5 e 2·x·5 = 10x com sinal negativo ⇒ (x - 5)²."
    },
    {
      "id": "E2Q11",
      "episodio": 2,
      "faseBoss": 2,
      "topico": "Diferença de Dois Quadrados",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Fatorando a expressão 9x² - 16, encontramos:",
      "alternativas": ["(3x - 4)²", "(9x + 4)(x - 4)", "(3x + 4)(3x - 4)", "(3x + 8)(3x - 2)"],
      "correta": 2,
      "dica": "9x² = (3x)² e 16 = 4². Aplique a² - b² = (a+b)(a-b).",
      "explicacao": "9x² - 16 = (3x)² - 4² = (3x + 4)(3x - 4)."
    },
    {
      "id": "E2Q12",
      "episodio": 2,
      "faseBoss": 2,
      "topico": "Simplificação de Frações Algébricas",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Para x ≠ -3, simplificando a fração algébrica (x² - 9) / (x + 3), obtém-se:",
      "alternativas": ["x - 3", "x + 3", "x - 9", "x² - 3"],
      "correta": 0,
      "dica": "Fatore o numerador x² - 9 = (x+3)(x-3) e cancele o fator comum com o denominador.",
      "explicacao": "[(x + 3)(x - 3)] / (x + 3) = x - 3."
    },
    {
      "id": "E2Q13",
      "episodio": 2,
      "faseBoss": 2,
      "topico": "Frações Algébricas (Evidência)",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Simplificando (4x² + 8x) / (4x) para x ≠ 0, encontramos:",
      "alternativas": ["x + 8", "x + 2", "4x + 2", "2x"],
      "correta": 1,
      "dica": "Coloque 4x em evidência no numerador antes de simplificar.",
      "explicacao": "4x(x + 2) / (4x) = x + 2."
    },
    {
      "id": "E2Q14",
      "episodio": 2,
      "faseBoss": 2,
      "topico": "Frações Algébricas (TQP)",
      "descritor": "EF09MA09",
      "dificuldade": 3,
      "enunciado": "Para x ≠ -3, qual é a forma simplificada de (x² + 6x + 9) / (x + 3) ?",
      "alternativas": ["x + 6", "x + 3", "x + 9", "2x + 3"],
      "correta": 1,
      "dica": "Reconheça o numerador como um Trinômio Quadrado Perfeito: (x + 3)².",
      "explicacao": "(x + 3)² / (x + 3) = x + 3."
    },
    {
      "id": "E2Q15",
      "episodio": 2,
      "faseBoss": 2,
      "topico": "Desafio Integrado de Fatoração",
      "descritor": "EF09MA09",
      "dificuldade": 3,
      "enunciado": "Sabendo que a + b = 10 e a - b = 4, qual é o valor numérico de a² - b² ?",
      "alternativas": ["14", "40", "84", "116"],
      "correta": 1,
      "dica": "Não precisa achar a e b separados! Fatore a² - b² = (a+b)(a-b).",
      "explicacao": "a² - b² = (a + b)(a - b) = 10 × 4 = 40."
    },

    {
      "id": "E3Q01",
      "episodio": 3,
      "faseBoss": 1,
      "topico": "Coeficientes da Equação do 2º Grau",
      "descritor": "EF09MA09",
      "dificuldade": 1,
      "enunciado": "Na equação do 2º grau 2x² - 7x + 3 = 0, os coeficientes (a, b, c) são, respectivamente:",
      "alternativas": ["(2, 7, 3)", "(2, -7, 3)", "(-7, 2, 3)", "(2, -7, -3)"],
      "correta": 1,
      "dica": "Na forma ax² + bx + c = 0, leve sempre o sinal que vem antes de cada coeficiente.",
      "explicacao": "a acompanha x² (2), b acompanha x (-7) e c é o termo independente (3)."
    },
    {
      "id": "E3Q02",
      "episodio": 3,
      "faseBoss": 1,
      "topico": "Equação Incompleta (b = 0)",
      "descritor": "EF09MA09",
      "dificuldade": 1,
      "enunciado": "Qual é o conjunto solução real da equação incompleta x² - 25 = 0 ?",
      "alternativas": ["{5}", "{-5, 5}", "{0, 5}", "{-25, 25}"],
      "correta": 1,
      "dica": "Isole x² = 25 e lembre que tanto (+5)² quanto (-5)² dão 25.",
      "explicacao": "x² = 25 ⇒ x = ±√25 ⇒ x = -5 ou x = 5."
    },
    {
      "id": "E3Q03",
      "episodio": 3,
      "faseBoss": 1,
      "topico": "Equação Incompleta (c = 0)",
      "descritor": "EF09MA09",
      "dificuldade": 1,
      "enunciado": "Quais são as raízes da equação incompleta 3x² - 12x = 0 ?",
      "alternativas": ["0 e 4", "0 e -4", "-2 e 2", "3 e 12"],
      "correta": 0,
      "dica": "Coloque x em evidência: 3x(x - 4) = 0. Quando c = 0, uma raiz é sempre 0!",
      "explicacao": "3x(x - 4) = 0 ⇒ 3x = 0 (x = 0) ou x - 4 = 0 (x = 4)."
    },
    {
      "id": "E3Q04",
      "episodio": 3,
      "faseBoss": 1,
      "topico": "Cálculo do Discriminante (Δ)",
      "descritor": "EF09MA09",
      "dificuldade": 1,
      "enunciado": "Qual é o valor do discriminante Δ = b² - 4ac da equação x² - 6x + 5 = 0 ?",
      "alternativas": ["16", "56", "-16", "26"],
      "correta": 0,
      "dica": "Identifique a = 1, b = -6, c = 5 e lembre que (-6)² = +36.",
      "explicacao": "Δ = (-6)² - 4(1)(5) = 36 - 20 = 16."
    },
    {
      "id": "E3Q05",
      "episodio": 3,
      "faseBoss": 1,
      "topico": "Interpretação do Discriminante",
      "descritor": "EF09MA09",
      "dificuldade": 1,
      "enunciado": "Quando calculamos o discriminante de uma equação do 2º grau e obtemos Δ < 0, concluímos que a equação:",
      "alternativas": [
        "possui duas raízes reais iguais.",
        "possui duas raízes reais negativas.",
        "não possui raízes no conjunto dos números reais.",
        "possui infinitas raízes reais."
      ],
      "correta": 2,
      "dica": "Na fórmula resolutiva aparece √Δ; nos números reais não existe raiz quadrada de número negativo.",
      "explicacao": "Se Δ < 0, √Δ não existe em ℝ, portanto a equação não tem raízes reais."
    },
    {
      "id": "E3Q06",
      "episodio": 3,
      "faseBoss": 2,
      "topico": "Raiz Dupla (Δ = 0)",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Para que a equação x² - 8x + c = 0 possua duas raízes reais e IGUAIS (Δ = 0), o valor de c deve ser:",
      "alternativas": ["8", "16", "32", "64"],
      "correta": 1,
      "dica": "Monte Δ = (-8)² - 4·1·c = 0 e resolva para c.",
      "explicacao": "64 - 4c = 0 ⇒ 4c = 64 ⇒ c = 16."
    },
    {
      "id": "E3Q07",
      "episodio": 3,
      "faseBoss": 1,
      "topico": "Resolução Completa (Bhaskara)",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Quais são as raízes da equação completa x² - 5x + 6 = 0 ?",
      "alternativas": ["-2 e -3", "2 e 3", "1 e 6", "-1 e 6"],
      "correta": 1,
      "dica": "Use Bhaskara (Δ = 25 - 24 = 1) ou procure dois números com soma 5 e produto 6.",
      "explicacao": "x = (5 ± 1)/2 ⇒ x₁ = 3 e x₂ = 2."
    },
    {
      "id": "E3Q08",
      "episodio": 3,
      "faseBoss": 2,
      "topico": "Fórmula Resolutiva com c Negativo",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Resolva a equação x² + 2x - 15 = 0. Suas raízes são:",
      "alternativas": ["3 e -5", "-3 e 5", "3 e 5", "-3 e -5"],
      "correta": 0,
      "dica": "Atenção ao sinal de -4ac: -4(1)(-15) = +60! Logo Δ = 4 + 60 = 64.",
      "explicacao": "Δ = 64 ⇒ √Δ = 8. x = (-2 ± 8)/2 ⇒ x₁ = 3 e x₂ = -5."
    },
    {
      "id": "E3Q09",
      "episodio": 3,
      "faseBoss": 2,
      "topico": "Equação com a ≠ 1",
      "descritor": "EF09MA09",
      "dificuldade": 3,
      "enunciado": "Quais são as raízes da equação 2x² - 7x + 3 = 0 ?",
      "alternativas": ["3 e 1/2", "-3 e -1/2", "6 e 1", "3 e 2"],
      "correta": 0,
      "dica": "Não esqueça que o denominador da fórmula é 2a = 4! Δ = 49 - 24 = 25.",
      "explicacao": "x = (7 ± 5)/4 ⇒ x₁ = 12/4 = 3 e x₂ = 2/4 = 1/2."
    },
    {
      "id": "E3Q10",
      "episodio": 3,
      "faseBoss": 2,
      "topico": "Relações de Soma e Produto",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Na equação x² - 9x + 14 = 0, a SOMA (S) e o PRODUTO (P) das raízes valem, respectivamente:",
      "alternativas": ["S = -9 e P = 14", "S = 9 e P = 14", "S = 14 e P = 9", "S = 9 e P = -14"],
      "correta": 1,
      "dica": "Use S = -b/a e P = c/a. Como b = -9, -b = +9!",
      "explicacao": "S = -(-9)/1 = 9 e P = 14/1 = 14 (as raízes são 2 e 7)."
    },
    {
      "id": "E3Q11",
      "episodio": 3,
      "faseBoss": 1,
      "topico": "Sistema de Equações do 1º Grau",
      "descritor": "D14",
      "dificuldade": 1,
      "enunciado": "Qual par ordenado (x, y) resolve o sistema:  x + y = 14  e  x - y = 4 ?",
      "alternativas": ["(9, 5)", "(10, 4)", "(8, 6)", "(5, 9)"],
      "correta": 0,
      "dica": "Use o método da adição somando as duas equações para eliminar y.",
      "explicacao": "2x = 18 ⇒ x = 9. Como 9 + y = 14, temos y = 5."
    },
    {
      "id": "E3Q12",
      "episodio": 3,
      "faseBoss": 2,
      "topico": "Sistema Linear por Subtração",
      "descritor": "D14",
      "dificuldade": 2,
      "enunciado": "Resolvendo o sistema  2x + y = 13  e  x + y = 8, qual é o valor de x e y?",
      "alternativas": ["x = 5 e y = 3", "x = 3 e y = 5", "x = 6 e y = 2", "x = 4 e y = 4"],
      "correta": 0,
      "dica": "Subtraia a 2ª equação da 1ª: (2x - x) + (y - y) = 13 - 8.",
      "explicacao": "Subtraindo as equações, x = 5. Substituindo em x + y = 8, y = 3."
    },
    {
      "id": "E3Q13",
      "episodio": 3,
      "faseBoss": 2,
      "topico": "Sistema do 2º Grau",
      "descritor": "EF09MA06",
      "dificuldade": 2,
      "enunciado": "Dois números positivos têm soma igual a 9 e produto igual a 20. Quais são esses números?",
      "alternativas": ["3 e 6", "4 e 5", "2 e 10", "1 e 8"],
      "correta": 1,
      "dica": "Monte x + y = 9 e x·y = 20, ou teste qual par tem 4+5=9 e 4×5=20.",
      "explicacao": "4 + 5 = 9 e 4 × 5 = 20."
    },
    {
      "id": "E3Q14",
      "episodio": 3,
      "faseBoss": 2,
      "topico": "Modelagem Área × Perímetro",
      "descritor": "EF09MA09",
      "dificuldade": 3,
      "enunciado": "Um painel retangular tem perímetro 20 m e área 24 m². Quais são suas dimensões?",
      "alternativas": ["8 m e 3 m", "6 m e 4 m", "12 m e 2 m", "5 m e 5 m"],
      "correta": 1,
      "dica": "Se o perímetro é 20, o semiperímetro (x + y) é 10; e a área é x·y = 24.",
      "explicacao": "x + y = 10 e x·y = 24 ⇒ 6 + 4 = 10 e 6 × 4 = 24."
    },
    {
      "id": "E3Q15",
      "episodio": 3,
      "faseBoss": 2,
      "topico": "Problema Textual Quadrático",
      "descritor": "EF09MA09",
      "dificuldade": 3,
      "enunciado": "O quadrado de um número positivo menos o seu triplo é igual a 10. Qual é esse número?",
      "alternativas": ["2", "4", "5", "6"],
      "correta": 2,
      "dica": "Traduza para x² - 3x = 10 ⇒ x² - 3x - 10 = 0 e pegue a raiz positiva.",
      "explicacao": "x² - 3x - 10 = 0 tem raízes 5 e -2. Como o número é positivo, x = 5."
    },

    {
      "id": "E4Q01",
      "episodio": 4,
      "faseBoss": 1,
      "topico": "Máquina de Função",
      "descritor": "EF09MA06",
      "dificuldade": 1,
      "enunciado": "Dada a função f(x) = 3x - 4, qual é o valor da imagem f(5) ?",
      "alternativas": ["11", "15", "19", "4"],
      "correta": 0,
      "dica": "Troque x por 5 na lei de formação: 3 × 5 - 4.",
      "explicacao": "f(5) = 3(5) - 4 = 15 - 4 = 11."
    },
    {
      "id": "E4Q02",
      "episodio": 4,
      "faseBoss": 1,
      "topico": "Domínio dado a Imagem",
      "descritor": "EF09MA06",
      "dificuldade": 1,
      "enunciado": "Na função f(x) = 2x + 7, qual valor de entrada x produz a saída f(x) = 19 ?",
      "alternativas": ["5", "6", "12", "45"],
      "correta": 1,
      "dica": "Iguale a lei ao valor de saída: 2x + 7 = 19.",
      "explicacao": "2x = 19 - 7 ⇒ 2x = 12 ⇒ x = 6."
    },
    {
      "id": "E4Q03",
      "episodio": 4,
      "faseBoss": 1,
      "topico": "Definição de Função",
      "descritor": "EF09MA06",
      "dificuldade": 1,
      "enunciado": "Para que uma relação de um conjunto A em um conjunto B seja considerada uma FUNÇÃO, é obrigatório que:",
      "alternativas": [
        "cada elemento de A se ligue a exatamente um único elemento de B.",
        "todos os elementos de B recebam obrigatoriamente uma flecha.",
        "um elemento de A possa ter duas saídas diferentes em B.",
        "sobrarem elementos em A sem nenhuma ligação."
      ],
      "correta": 0,
      "dica": "Lembre da 'máquina de transformação': toda entrada do domínio tem que gerar UMA única saída.",
      "explicacao": "Função é dependência unívoca: nenhum elemento do domínio fica sem saída e nenhum tem duas saídas."
    },
    {
      "id": "E4Q04",
      "episodio": 4,
      "faseBoss": 1,
      "topico": "Função em Situação Cotidiana",
      "descritor": "EF09MA06",
      "dificuldade": 1,
      "enunciado": "Um transporte por aplicativo em Maceió cobra taxa fixa de R$ 5,00 mais R$ 2,50 por quilômetro rodado. Quanto custará uma corrida de 6 km?",
      "alternativas": ["R$ 15,00", "R$ 17,50", "R$ 20,00", "R$ 22,50"],
      "correta": 2,
      "dica": "Use P(x) = 2,50x + 5,00 com x = 6.",
      "explicacao": "P(6) = 2,50 × 6 + 5 = 15 + 5 = R$ 20,00."
    },
    {
      "id": "E4Q05",
      "episodio": 4,
      "faseBoss": 1,
      "topico": "Quadrantes no Plano Cartesiano",
      "descritor": "EF09MA06",
      "dificuldade": 1,
      "enunciado": "Observe o ponto P(-3, 2) destacado no plano cartesiano abaixo. Em qual quadrante ele está localizado?",
      "svgTipo": "cartesian_point",
      "svgDados": {"points": [{"x": -3, "y": 2, "label": "P(-3, 2)"}]},
      "alternativas": ["1º quadrante", "2º quadrante", "3º quadrante", "4º quadrante"],
      "correta": 1,
      "dica": "Os quadrantes são contados no sentido anti-horário: 1º (+,+), 2º (-,+), 3º (-,-), 4º (+,-).",
      "explicacao": "Como x = -3 < 0 e y = 2 > 0, o ponto P está no 2º quadrante."
    },
    {
      "id": "E4Q06",
      "episodio": 4,
      "faseBoss": 1,
      "topico": "Pontos sobre os Eixos",
      "descritor": "EF09MA06",
      "dificuldade": 1,
      "enunciado": "Qual par ordenado representa corretamente o ponto A destacado sobre o eixo vertical no gráfico?",
      "svgTipo": "cartesian_point",
      "svgDados": {"points": [{"x": 0, "y": -4, "label": "A"}]},
      "alternativas": ["(-4, 0)", "(0, -4)", "(0, 4)", "(-4, -4)"],
      "correta": 1,
      "dica": "Em todo par ordenado (x, y), o 1º número é o eixo horizontal (x) e o 2º é o vertical (y).",
      "explicacao": "O ponto está na vertical do 0 em x e na altura -4 em y: (0, -4)."
    },
    {
      "id": "E4Q07",
      "episodio": 4,
      "faseBoss": 2,
      "topico": "Leitura de Gráfico Linear",
      "descritor": "EF09MA06",
      "dificuldade": 2,
      "enunciado": "O gráfico abaixo mostra uma função linear passando por (0, 2) e (3, 8). Qual é o valor de y quando x = 2 ?",
      "svgTipo": "cartesian_line",
      "svgDados": {"p1": [0, 2], "p2": [3, 8], "label": "y = 2x + 2"},
      "alternativas": ["4", "5", "6", "7"],
      "correta": 2,
      "dica": "A cada 1 unidade em x, o valor de y sobe 2 unidades (pois de 0 a 3 subiu 6).",
      "explicacao": "A taxa é (8-2)/3 = 2 por unidade. Em x = 2: y = 2 + 2(2) = 6."
    },
    {
      "id": "E4Q08",
      "episodio": 4,
      "faseBoss": 2,
      "topico": "Zero da Função no Gráfico",
      "descritor": "EF09MA06",
      "dificuldade": 2,
      "enunciado": "O gráfico de descarga de uma bateria liga (0, 10) a (5, 0). Para qual valor de x a função se anula (y = 0)?",
      "svgTipo": "cartesian_line",
      "svgDados": {"p1": [0, 10], "p2": [5, 0], "label": "Descarga"},
      "alternativas": ["x = 0", "x = 2", "x = 5", "x = 10"],
      "correta": 2,
      "dica": "O zero da função é o ponto onde a reta toca o eixo horizontal (eixo x).",
      "explicacao": "A reta cruza o eixo x no ponto (5, 0), portanto o zero da função é x = 5."
    },
    {
      "id": "E4Q09",
      "episodio": 4,
      "faseBoss": 2,
      "topico": "Tabela → Lei de Formação",
      "descritor": "EF09MA06",
      "dificuldade": 2,
      "enunciado": "Uma tabela de função associa: x=1 → y=5; x=2 → y=8; x=3 → y=11; x=4 → y=14. Qual é a lei dessa função?",
      "alternativas": ["y = 2x + 3", "y = 3x + 2", "y = 5x", "y = 3x - 2"],
      "correta": 1,
      "dica": "Observe de quanto em quanto y aumenta (+3) e teste x = 1 nas alternativas.",
      "explicacao": "y sobe 3 a cada passo em x (coeficiente 3). Para x=1: 3(1)+2 = 5. Lei: y = 3x + 2."
    },
    {
      "id": "E4Q10",
      "episodio": 4,
      "faseBoss": 2,
      "topico": "Função com Entrada Negativa",
      "descritor": "EF09MA06",
      "dificuldade": 2,
      "enunciado": "Considere f(x) = -2x + 6. Quanto vale f(-3) ?",
      "alternativas": ["0", "12", "-12", "1"],
      "correta": 1,
      "dica": "Multiplique com atenção aos sinais: (-2) × (-3) = +6.",
      "explicacao": "f(-3) = -2(-3) + 6 = +6 + 6 = 12."
    },
    {
      "id": "E4Q11",
      "episodio": 4,
      "faseBoss": 1,
      "topico": "Interpretação de Gráfico (Alagoas/Escola)",
      "descritor": "D09",
      "dificuldade": 1,
      "enunciado": "O gráfico mostra a coleta de recicláveis (em kg) pelas turmas do 9º ano na gincana escolar. Qual a diferença entre a maior e a menor coleta?",
      "svgTipo": "bar_chart",
      "svgDados": {"title": "Coleta de Recicláveis (kg)", "bars": [{"label": "9º A", "val": 32}, {"label": "9º B", "val": 46}, {"label": "9º C", "val": 38}, {"label": "9º D", "val": 44}]},
      "alternativas": ["10 kg", "12 kg", "14 kg", "16 kg"],
      "correta": 2,
      "dica": "Compare a barra mais alta (9º B = 46) com a barra mais baixa (9º A = 32).",
      "explicacao": "46 - 32 = 14 kg de diferença."
    },
    {
      "id": "E4Q12",
      "episodio": 4,
      "faseBoss": 2,
      "topico": "Soma de Dados em Gráfico",
      "descritor": "D09",
      "dificuldade": 1,
      "enunciado": "O gráfico indica o total diário de missões concluídas nos Chromebooks de segunda a quinta. Qual foi o total acumulado nos 4 dias?",
      "svgTipo": "bar_chart",
      "svgDados": {"title": "Missões Concluídas / Dia", "bars": [{"label": "Seg", "val": 18}, {"label": "Ter", "val": 24}, {"label": "Qua", "val": 30}, {"label": "Qui", "val": 28}]},
      "alternativas": ["90", "96", "100", "108"],
      "correta": 2,
      "dica": "Some as quatro barras: 18 + 24 + 30 + 28.",
      "explicacao": "18 + 24 = 42; 42 + 30 = 72; 72 + 28 = 100 missões."
    },
    {
      "id": "E4Q13",
      "episodio": 4,
      "faseBoss": 2,
      "topico": "Conjunto Imagem",
      "descritor": "EF09MA06",
      "dificuldade": 2,
      "enunciado": "Dada a função f(x) = x² + 1 com domínio D = {-1, 0, 2}, qual é o seu Conjunto Imagem?",
      "alternativas": ["{0, 1, 5}", "{1, 2, 5}", "{-1, 0, 2}", "{2, 3, 5}"],
      "correta": 1,
      "dica": "Calcule f(-1), f(0) e f(2) lembrando que (-1)² = +1.",
      "explicacao": "f(-1) = 1+1 = 2; f(0) = 0+1 = 1; f(2) = 4+1 = 5. Imagem = {1, 2, 5}."
    },
    {
      "id": "E4Q14",
      "episodio": 4,
      "faseBoss": 2,
      "topico": "Taxa de Variação Decrescente",
      "descritor": "EF09MA06",
      "dificuldade": 2,
      "enunciado": "Um reservatório tem 120 L de água e esvazia à taxa constante de 15 L por minuto. Após quantos minutos restarão 45 L?",
      "alternativas": ["3 min", "4 min", "5 min", "6 min"],
      "correta": 2,
      "dica": "Descubra quantos litros saíram (120 - 45 = 75) e divida pela vazão (15 L/min).",
      "explicacao": "120 - 15t = 45 ⇒ 15t = 75 ⇒ t = 5 minutos."
    },
    {
      "id": "E4Q15",
      "episodio": 4,
      "faseBoss": 2,
      "topico": "Interseção de Funções",
      "descritor": "EF09MA06",
      "dificuldade": 3,
      "enunciado": "Duas tarifas seguem as leis A(x) = 2x + 4 e B(x) = 4x. Em qual ponto (x, y) elas têm exatamente o mesmo valor?",
      "alternativas": ["(2, 8)", "(4, 12)", "(1, 6)", "(3, 10)"],
      "correta": 0,
      "dica": "Iguale as duas leis: 2x + 4 = 4x, ache x e depois calcule y.",
      "explicacao": "4 = 2x ⇒ x = 2. Substituindo: y = 4(2) = 8. Ponto: (2, 8)."
    },

    {
      "id": "E5Q01",
      "episodio": 5,
      "faseBoss": 1,
      "topico": "Planificação de Sólidos (3D)",
      "descritor": "D02",
      "dificuldade": 1,
      "enunciado": "Observe o molde abaixo formado por 3 retângulos centrais e 2 triângulos nas extremidades. Ao dobrá-lo, qual sólido se forma?",
      "svgTipo": "net_3d",
      "svgDados": {"shape": "prisma_tri"},
      "alternativas": ["Pirâmide triangular", "Prisma de base triangular", "Cubo", "Cilindro"],
      "correta": 1,
      "dica": "Duas bases iguais paralelas (triângulos) ligadas por faces laterais retangulares definem um prisma.",
      "explicacao": "2 bases triangulares + 3 faces laterais retangulares = Prisma triangular."
    },
    {
      "id": "E5Q02",
      "episodio": 5,
      "faseBoss": 1,
      "topico": "Planificação de Pirâmide",
      "descritor": "D02",
      "dificuldade": 1,
      "enunciado": "Qual sólido geométrico corresponde à planificação abaixo (1 quadrado central cercado por 4 triângulos)?",
      "svgTipo": "net_3d",
      "svgDados": {"shape": "piramide_quad"},
      "alternativas": ["Prisma quadrangular", "Cubo", "Pirâmide de base quadrada", "Cone"],
      "correta": 2,
      "dica": "Apenas UMA base poligonal com faces laterais triangulares que se encontram num vértice é uma pirâmide.",
      "explicacao": "1 base quadrada + 4 faces triangulares = Pirâmide de base quadrada."
    },
    {
      "id": "E5Q03",
      "episodio": 5,
      "faseBoss": 1,
      "topico": "Elementos do Cubo",
      "descritor": "D02",
      "dificuldade": 1,
      "enunciado": "Quantas faces, vértices e arestas possui um cubo (hexaedro regular)?",
      "alternativas": [
        "6 faces, 8 vértices e 12 arestas",
        "6 faces, 6 vértices e 12 arestas",
        "8 faces, 6 vértices e 10 arestas",
        "4 faces, 8 vértices e 8 arestas"
      ],
      "correta": 0,
      "dica": "Pense num dado comum (6 faces), 4 cantos em cima + 4 embaixo (8 vértices) e 12 quinas.",
      "explicacao": "O cubo tem F = 6, V = 8 e A = 12 (confirmando Euler: V + F - A = 8 + 6 - 12 = 2)."
    },
    {
      "id": "E5Q04",
      "episodio": 5,
      "faseBoss": 1,
      "topico": "Hierarquia de Quadriláteros",
      "descritor": "D04",
      "dificuldade": 2,
      "enunciado": "Sobre a classificação dos quadriláteros por suas propriedades, qual afirmação é VERDADEIRA?",
      "alternativas": [
        "Todo retângulo é um quadrado.",
        "Todo quadrado é um retângulo e também um losango.",
        "Nenhum losango é paralelogramo.",
        "Todo paralelogramo possui os 4 ângulos retos."
      ],
      "correta": 1,
      "dica": "O quadrado reúne 4 ângulos retos (propriedade do retângulo) e 4 lados iguais (propriedade do losango).",
      "explicacao": "Como tem 4 ângulos de 90° e 4 lados congruentes, todo quadrado é simultaneamente retângulo e losango."
    },
    {
      "id": "E5Q05",
      "episodio": 5,
      "faseBoss": 1,
      "topico": "Propriedades dos Quadriláteros",
      "descritor": "D04",
      "dificuldade": 1,
      "enunciado": "Qual quadrilátero possui obrigatoriamente os 4 lados de mesma medida, sem exigir que os ângulos internos sejam de 90°?",
      "alternativas": ["Trapézio", "Retângulo", "Losango", "Pentágono"],
      "correta": 2,
      "dica": "Lembre da forma de pipa/bandeira do Brasil: 4 lados congruentes e diagonais perpendiculares.",
      "explicacao": "O losango é definido por ter os 4 lados congruentes; só vira quadrado se os ângulos forem 90°."
    },
    {
      "id": "E5Q06",
      "episodio": 5,
      "faseBoss": 2,
      "topico": "Ângulos no Paralelogramo",
      "descritor": "D04",
      "dificuldade": 2,
      "enunciado": "Em um paralelogramo, dois ângulos consecutivos são suplementares (somam 180°). Se um ângulo mede 65°, quanto mede seu consecutivo?",
      "alternativas": ["25°", "65°", "115°", "125°"],
      "correta": 2,
      "dica": "Faça 180° - 65°.",
      "explicacao": "180° - 65° = 115°."
    },
    {
      "id": "E5Q07",
      "episodio": 5,
      "faseBoss": 1,
      "topico": "Soma de Ângulos do Pentágono",
      "descritor": "D15",
      "dificuldade": 1,
      "enunciado": "Como mostra a decomposição abaixo, um pentágono convexo pode ser dividido em 3 triângulos. Qual é a soma de seus ângulos internos?",
      "svgTipo": "polygon_angles",
      "svgDados": {"sides": 5},
      "alternativas": ["360°", "450°", "540°", "720°"],
      "correta": 2,
      "dica": "Cada triângulo soma 180°; com 3 triângulos, faça 3 × 180°.",
      "explicacao": "S = (5 - 2) × 180° = 3 × 180° = 540°."
    },
    {
      "id": "E5Q08",
      "episodio": 5,
      "faseBoss": 2,
      "topico": "Soma de Ângulos do Hexágono",
      "descritor": "D15",
      "dificuldade": 2,
      "enunciado": "Qual é a soma dos ângulos internos de um hexágono convexo (polígono de 6 lados)?",
      "alternativas": ["540°", "600°", "720°", "900°"],
      "correta": 2,
      "dica": "Use S = (n - 2) × 180° com n = 6.",
      "explicacao": "(6 - 2) × 180° = 4 × 180° = 720°."
    },
    {
      "id": "E5Q09",
      "episodio": 5,
      "faseBoss": 2,
      "topico": "Polígono Regular",
      "descritor": "D15",
      "dificuldade": 2,
      "enunciado": "Em um hexágono REGULAR (todos os 6 lados e 6 ângulos iguais), quanto mede cada ângulo interno?",
      "svgTipo": "polygon_angles",
      "svgDados": {"sides": 6},
      "alternativas": ["90°", "108°", "120°", "135°"],
      "correta": 2,
      "dica": "Divida a soma total (720°) igualmente pelos 6 ângulos.",
      "explicacao": "720° ÷ 6 = 120°."
    },
    {
      "id": "E5Q10",
      "episodio": 5,
      "faseBoss": 2,
      "topico": "Ângulo Desconhecido no Quadrilátero",
      "descritor": "D15",
      "dificuldade": 2,
      "enunciado": "Em um quadrilátero convexo, três ângulos internos medem 80°, 95° e 110°. Quanto mede o quarto ângulo?",
      "alternativas": ["65°", "75°", "85°", "95°"],
      "correta": 1,
      "dica": "A soma dos 4 ângulos internos de qualquer quadrilátero é sempre 360°.",
      "explicacao": "80° + 95° + 110° = 285°. Logo, 360° - 285° = 75°."
    },
    {
      "id": "E5Q11",
      "episodio": 5,
      "faseBoss": 1,
      "topico": "Perímetro × Área (Retângulo)",
      "descritor": "D12",
      "dificuldade": 1,
      "enunciado": "O painel retangular abaixo mede 9 m por 4 m. Quais são, respectivamente, seu PERÍMETRO e sua ÁREA?",
      "svgTipo": "rect_area",
      "svgDados": {"kind": "rect", "w": 9, "h": 4},
      "alternativas": ["13 m e 36 m²", "26 m e 36 m²", "36 m e 26 m²", "26 m e 18 m²"],
      "correta": 1,
      "dica": "Perímetro = contorno (9+4+9+4). Área = superfície (9 × 4).",
      "explicacao": "Perímetro = 2(9 + 4) = 26 m; Área = 9 × 4 = 36 m²."
    },
    {
      "id": "E5Q12",
      "episodio": 5,
      "faseBoss": 2,
      "topico": "Do Perímetro para a Área",
      "descritor": "D12",
      "dificuldade": 2,
      "enunciado": "Um terreno em formato de QUADRADO tem perímetro igual a 32 m. Qual é a área desse terreno?",
      "alternativas": ["16 m²", "32 m²", "64 m²", "128 m²"],
      "correta": 2,
      "dica": "Primeiro descubra o lado dividindo o perímetro por 4; depois eleve o lado ao quadrado.",
      "explicacao": "Lado = 32 ÷ 4 = 8 m. Área = 8 × 8 = 64 m²."
    },
    {
      "id": "E5Q13",
      "episodio": 5,
      "faseBoss": 2,
      "topico": "Área do Triângulo",
      "descritor": "D12",
      "dificuldade": 2,
      "enunciado": "Qual é a área do triângulo ilustrado com base 12 cm e altura 7 cm?",
      "svgTipo": "rect_area",
      "svgDados": {"kind": "tri", "w": 12, "h": 7},
      "alternativas": ["19 cm²", "42 cm²", "84 cm²", "38 cm²"],
      "correta": 1,
      "dica": "Na área do triângulo, lembre de dividir por 2: (base × altura) ÷ 2.",
      "explicacao": "Área = (12 × 7) ÷ 2 = 84 ÷ 2 = 42 cm²."
    },
    {
      "id": "E5Q14",
      "episodio": 5,
      "faseBoss": 2,
      "topico": "Área por Subtração (Figura em L)",
      "descritor": "D12",
      "dificuldade": 2,
      "enunciado": "De uma placa retangular de 8 m × 5 m retirou-se um recorte de 3 m × 2 m no canto, como na figura. Qual a área restante?",
      "svgTipo": "rect_area",
      "svgDados": {"kind": "lshape", "w": 8, "h": 5, "cw": 3, "ch": 2},
      "alternativas": ["30 m²", "34 m²", "40 m²", "46 m²"],
      "correta": 1,
      "dica": "Calcule a área total (8 × 5) e subtraia a área recortada (3 × 2).",
      "explicacao": "Área total = 40 m²; recorte = 6 m². Restante: 40 - 6 = 34 m²."
    },
    {
      "id": "E5Q15",
      "episodio": 5,
      "faseBoss": 2,
      "topico": "Ampliação de Área",
      "descritor": "D12",
      "dificuldade": 3,
      "enunciado": "Um quadrado tem área de 9 cm². Se DOBRARMOS a medida de todos os seus lados, qual será a nova área?",
      "alternativas": ["18 cm²", "27 cm²", "36 cm²", "81 cm²"],
      "correta": 2,
      "dica": "Se a área é 9, o lado mede 3 cm. Dobrando o lado, ele vira 6 cm!",
      "explicacao": "Lado 3 → 6 cm. Nova área = 6² = 36 cm² (dobrar o lado quadruplica a área)."
    },

    {
      "id": "E6Q01",
      "episodio": 6,
      "faseBoss": 1,
      "topico": "Porcentagem e Desconto",
      "descritor": "EF07MA02",
      "dificuldade": 1,
      "enunciado": "Um equipamento de R$ 2.000,00 recebe 15% de desconto à vista. Qual será o preço final pago?",
      "alternativas": ["R$ 1.700,00", "R$ 1.850,00", "R$ 1.750,00", "R$ 1.600,00"],
      "correta": 0,
      "dica": "10% de 2000 é 200; 5% é 100. Logo 15% vale 300 reais de desconto.",
      "explicacao": "15% de 2000 = 300. Preço final: 2000 - 300 = R$ 1.700,00."
    },
    {
      "id": "E6Q02",
      "episodio": 6,
      "faseBoss": 1,
      "topico": "Acréscimo Percentual",
      "descritor": "EF07MA02",
      "dificuldade": 1,
      "enunciado": "Um ingresso de R$ 40,00 sofreu reajuste (acréscimo) de 20%. Qual é o novo valor?",
      "alternativas": ["R$ 44,00", "R$ 48,00", "R$ 50,00", "R$ 60,00"],
      "correta": 1,
      "dica": "10% de 40 é 4; então 20% é 8 reais a mais.",
      "explicacao": "40 + 0,20 × 40 = 40 + 8 = R$ 48,00."
    },
    {
      "id": "E6Q03",
      "episodio": 6,
      "faseBoss": 1,
      "topico": "Notação Científica Aplicada (Física EM)",
      "descritor": "EF09MA04",
      "dificuldade": 2,
      "enunciado": "Um pulso percorre 4,5 × 10⁶ metros em 1,5 × 10² segundos. Qual é sua velocidade média (distância ÷ tempo)?",
      "alternativas": ["3 × 10⁴ m/s", "3 × 10⁸ m/s", "3 × 10³ m/s", "6 × 10⁴ m/s"],
      "correta": 0,
      "dica": "Divida 4,5 ÷ 1,5 e subtraia os expoentes: 6 - 2.",
      "explicacao": "4,5 ÷ 1,5 = 3 e 10⁶ ÷ 10² = 10⁴ ⇒ 3 × 10⁴ m/s."
    },
    {
      "id": "E6Q04",
      "episodio": 6,
      "faseBoss": 1,
      "topico": "Produto Notável (Revisão EM)",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Qual expressão equivale ao desenvolvimento de (3x - 2)² ?",
      "alternativas": ["9x² - 4", "9x² - 6x + 4", "9x² - 12x + 4", "3x² - 12x + 4"],
      "correta": 2,
      "dica": "(3x)² - 2(3x)(2) + 2².",
      "explicacao": "9x² - 12x + 4."
    },
    {
      "id": "E6Q05",
      "episodio": 6,
      "faseBoss": 1,
      "topico": "Fração Algébrica",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Para x ≠ 4, simplificando (x² - 16) / (x - 4) obtemos:",
      "alternativas": ["x - 4", "x + 4", "x - 12", "x + 8"],
      "correta": 1,
      "dica": "Fatore x² - 16 = (x + 4)(x - 4).",
      "explicacao": "[(x + 4)(x - 4)] / (x - 4) = x + 4."
    },
    {
      "id": "E6Q06",
      "episodio": 6,
      "faseBoss": 2,
      "topico": "Sistemas no Cotidiano",
      "descritor": "D14",
      "dificuldade": 2,
      "enunciado": "Na cantina, 2 salgados e 1 suco custam R$ 16,00; já 1 salgado e 1 suco custam R$ 10,00. Quanto custa 1 salgado?",
      "alternativas": ["R$ 4,00", "R$ 5,00", "R$ 6,00", "R$ 8,00"],
      "correta": 2,
      "dica": "Compare os dois pedidos: a diferença de 1 salgado a mais fez a conta subir R$ 6,00!",
      "explicacao": "(2s + u) - (s + u) = 16 - 10 ⇒ s = R$ 6,00."
    },
    {
      "id": "E6Q07",
      "episodio": 6,
      "faseBoss": 2,
      "topico": "Sistema Clássico (Rodas)",
      "descritor": "D14",
      "dificuldade": 2,
      "enunciado": "Em um pátio há 12 veículos entre carros (4 rodas) e motos (2 rodas), totalizando 34 rodas. Quantos CARROS estão lá?",
      "alternativas": ["4 carros", "5 carros", "6 carros", "7 carros"],
      "correta": 1,
      "dica": "Monte c + m = 12 e 4c + 2m = 34 (ou substitua m = 12 - c).",
      "explicacao": "4c + 2(12 - c) = 34 ⇒ 2c + 24 = 34 ⇒ 2c = 10 ⇒ c = 5 carros."
    },
    {
      "id": "E6Q08",
      "episodio": 6,
      "faseBoss": 2,
      "topico": "Função Afim Aplicada",
      "descritor": "EF09MA06",
      "dificuldade": 2,
      "enunciado": "Um plano de internet custa R$ 30 fixos mais R$ 4 por GB extra usado. Se a fatura fechou em R$ 54, quantos GB extras foram usados?",
      "alternativas": ["4 GB", "5 GB", "6 GB", "8 GB"],
      "correta": 2,
      "dica": "Resolva 30 + 4x = 54.",
      "explicacao": "4x = 54 - 30 = 24 ⇒ x = 6 GB."
    },
    {
      "id": "E6Q09",
      "episodio": 6,
      "faseBoss": 2,
      "topico": "Gráfico → Lei da Função",
      "descritor": "EF09MA06",
      "dificuldade": 2,
      "enunciado": "O gráfico abaixo passa pelos pontos (0, 3) e (4, 15). Qual é a lei de formação dessa função?",
      "svgTipo": "cartesian_line",
      "svgDados": {"p1": [0, 3], "p2": [4, 15], "label": "f(x) = ?"},
      "alternativas": ["f(x) = 3x + 3", "f(x) = 4x + 3", "f(x) = 3x + 15", "f(x) = 12x + 3"],
      "correta": 0,
      "dica": "O ponto (0, 3) dá o termo fixo (+3). A inclinação é (15 - 3) ÷ 4 = 3.",
      "explicacao": "Coeficiente angular = 12 ÷ 4 = 3; corta y em 3. Lei: f(x) = 3x + 3."
    },
    {
      "id": "E6Q10",
      "episodio": 6,
      "faseBoss": 2,
      "topico": "Evolução em Gráfico de Barras",
      "descritor": "D09",
      "dificuldade": 1,
      "enunciado": "O gráfico registra a média de acertos (%) da turma em 4 simulados ao longo do ano. Qual foi o ganho total de S1 para S4?",
      "svgTipo": "bar_chart",
      "svgDados": {"title": "Evolução nos Simulados (%)", "bars": [{"label": "S1", "val": 52}, {"label": "S2", "val": 64}, {"label": "S3", "val": 70}, {"label": "S4", "val": 82}]},
      "alternativas": ["20 pontos percentuais", "26 pontos percentuais", "30 pontos percentuais", "32 pontos percentuais"],
      "correta": 2,
      "dica": "Subtraia o valor de S1 (52) do valor de S4 (82).",
      "explicacao": "82 - 52 = 30 pontos percentuais de evolução."
    },
    {
      "id": "E6Q11",
      "episodio": 6,
      "faseBoss": 2,
      "topico": "Área × Equação do 2º Grau",
      "descritor": "EF09MA09",
      "dificuldade": 3,
      "enunciado": "Um retângulo tem largura x e comprimento (x + 3). Sabendo que sua área é 40 m², qual é a largura x?",
      "alternativas": ["4 m", "5 m", "6 m", "8 m"],
      "correta": 1,
      "dica": "Monte x(x + 3) = 40 ⇒ x² + 3x - 40 = 0 (ou procure dois números com diferença 3 cujo produto é 40).",
      "explicacao": "5 × (5 + 3) = 5 × 8 = 40 m². Logo, x = 5 m."
    },
    {
      "id": "E6Q12",
      "episodio": 6,
      "faseBoss": 2,
      "topico": "Soma das Raízes",
      "descritor": "EF09MA09",
      "dificuldade": 2,
      "enunciado": "Se x₁ e x₂ são as raízes de x² - 10x + 21 = 0, qual é o valor de x₁ + x₂ ?",
      "alternativas": ["-10", "10", "21", "11"],
      "correta": 1,
      "dica": "Use a relação direta S = -b/a sem nem precisar calcular Bhaskara!",
      "explicacao": "S = -(-10)/1 = 10 (as raízes são 3 e 7; 3 + 7 = 10)."
    },
    {
      "id": "E6Q13",
      "episodio": 6,
      "faseBoss": 2,
      "topico": "Área do Trapézio",
      "descritor": "D12",
      "dificuldade": 2,
      "enunciado": "Uma rampa de acesso tem forma de trapézio com bases 10 m e 6 m e altura 5 m. Qual é a sua área?",
      "alternativas": ["30 m²", "40 m²", "60 m²", "80 m²"],
      "correta": 1,
      "dica": "Área do trapézio = [(Base maior + Base menor) × altura] ÷ 2.",
      "explicacao": "[(10 + 6) × 5] ÷ 2 = (16 × 5) ÷ 2 = 80 ÷ 2 = 40 m²."
    },
    {
      "id": "E6Q14",
      "episodio": 6,
      "faseBoss": 2,
      "topico": "Área da Planificação do Cubo",
      "descritor": "D02",
      "dificuldade": 2,
      "enunciado": "Um cubo tem aresta medindo 4 cm. Qual é a área TOTAL de sua planificação (soma das 6 faces)?",
      "alternativas": ["24 cm²", "48 cm²", "64 cm²", "96 cm²"],
      "correta": 3,
      "dica": "Cada face é um quadrado de 4 × 4 = 16 cm², e o cubo tem 6 faces iguais.",
      "explicacao": "Área total = 6 × 4² = 6 × 16 = 96 cm²."
    },
    {
      "id": "E6Q15",
      "episodio": 6,
      "faseBoss": 3,
      "bonusPitagoras": true,
      "topico": "RUPTURA PITAGÓRICA (Bônus 3× Dano)",
      "descritor": "D10",
      "dificuldade": 2,
      "enunciado": "[FASE FINAL · BÔNUS D10] Um cabo de aço liga o topo de uma torre de 8 m de altura a um ponto no solo a 6 m da base (ângulo reto). Qual é o comprimento do cabo?",
      "svgTipo": "pythagoras",
      "svgDados": {"a": "8 m", "b": "6 m", "c": "x = ?", "title": "Torre do Portal"},
      "alternativas": ["10 m", "12 m", "14 m", "√14 m"],
      "correta": 0,
      "dica": "Aplique o Teorema de Pitágoras: x² = 8² + 6².",
      "explicacao": "x² = 64 + 36 = 100 ⇒ x = √100 = 10 m (triângulo pitagórico 6-8-10)."
    },
    {
      "id": "E6Q16",
      "episodio": 6,
      "faseBoss": 3,
      "bonusPitagoras": true,
      "topico": "RUPTURA PITAGÓRICA (Bônus 3× Dano)",
      "descritor": "D10",
      "dificuldade": 3,
      "enunciado": "[FASE FINAL · BÔNUS D10] Para atravessar o pátio retangular de 5 m por 12 m até o Portal, um aluno pode ir pela borda (5 + 12) ou cortar pela diagonal. Quantos metros ele ECONOMIZA indo pela diagonal?",
      "svgTipo": "pythagoras",
      "svgDados": {"a": "5 m", "b": "12 m", "c": "d = ?", "title": "Atalho Diagonal"},
      "alternativas": ["3 m", "4 m", "13 m", "17 m"],
      "correta": 1,
      "dica": "Ache primeiro a diagonal d² = 5² + 12² = 169 (d = 13 m) e depois compare com a borda (5 + 12 = 17 m)!",
      "explicacao": "Diagonal d = √(25 + 144) = √169 = 13 m. Pela borda seriam 17 m. Economia: 17 - 13 = 4 m."
    }
  ]
}/*BANK_JSON_END*/;

/* ============================================================================
   Renderizador SVG Matemático Inline (Planos Cartesianos, Gráficos, 3D, Pitágoras)
   ============================================================================ */
function renderMathSvg(svgTipo, svgDados) {
  if (!svgTipo || !svgDados) return "";
  if (svgTipo === "cartesian_point") {
    const cx = 130, cy = 95, step = 18;
    let grid = "";
    for (let i = -5; i <= 5; i++) {
      const gx = cx + i * step;
      grid += `<line x1="${gx}" y1="12" x2="${gx}" y2="178" stroke="rgba(148,163,184,0.18)" stroke-width="1"/>`;
    }
    for (let j = -4; j <= 4; j++) {
      const gy = cy - j * step;
      grid += `<line x1="30" y1="${gy}" x2="230" y2="${gy}" stroke="rgba(148,163,184,0.18)" stroke-width="1"/>`;
    }
    let pts = "";
    (svgDados.points || []).forEach(function (p) {
      const px = cx + p.x * step;
      const py = cy - p.y * step;
      pts += `<line x1="${px}" y1="${cy}" x2="${px}" y2="${py}" stroke="#FFB800" stroke-width="1.5" stroke-dasharray="3 3"/>
              <line x1="${cx}" y1="${py}" x2="${px}" y2="${py}" stroke="#FFB800" stroke-width="1.5" stroke-dasharray="3 3"/>
              <circle cx="${px}" cy="${py}" r="5.5" fill="#FF2A85" stroke="#FFFFFF" stroke-width="2"/>
              <text x="${px + 8}" y="${py - 6}" fill="#00F0FF" font-size="12" font-weight="700">${p.label}</text>`;
    });
    return `<svg viewBox="0 0 260 190" width="260" height="190" aria-label="Plano Cartesiano">
      ${grid}
      <line x1="28" y1="${cy}" x2="236" y2="${cy}" stroke="#94A3B8" stroke-width="2"/>
      <line x1="${cx}" y1="10" x2="${cx}" y2="180" stroke="#94A3B8" stroke-width="2"/>
      <text x="240" y="${cy + 4}" fill="#94A3B8" font-size="12" font-weight="700">x</text>
      <text x="${cx + 6}" y="18" fill="#94A3B8" font-size="12" font-weight="700">y</text>
      <text x="${cx - 12}" y="${cy + 14}" fill="#94A3B8" font-size="10">0</text>
      <text x="${cx - 3 * step - 6}" y="${cy + 14}" fill="#94A3B8" font-size="10">-3</text>
      <text x="${cx + 3 * step - 3}" y="${cy + 14}" fill="#94A3B8" font-size="10">3</text>
      <text x="${cx + 6}" y="${cy - 2 * step + 4}" fill="#94A3B8" font-size="10">2</text>
      <text x="${cx + 6}" y="${cy + 4 * step + 4}" fill="#94A3B8" font-size="10">-4</text>
      ${pts}
    </svg>`;
  }

  if (svgTipo === "cartesian_line") {
    const p1 = svgDados.p1, p2 = svgDados.p2;
    const maxX = Math.max(p1[0], p2[0], 5);
    const maxY = Math.max(p1[1], p2[1], 10);
    const mapX = function (x) { return 48 + (x / maxX) * 175; };
    const mapY = function (y) { return 155 - (y / maxY) * 120; };
    const x1 = mapX(p1[0]), y1 = mapY(p1[1]);
    const x2 = mapX(p2[0]), y2 = mapY(p2[1]);
    return `<svg viewBox="0 0 270 185" width="270" height="185" aria-label="Gráfico de Função Linear">
      <line x1="48" y1="20" x2="48" y2="162" stroke="#94A3B8" stroke-width="2"/>
      <line x1="40" y1="155" x2="245" y2="155" stroke="#94A3B8" stroke-width="2"/>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#39FF88" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="${x1}" cy="${y1}" r="5" fill="#00F0FF" stroke="#FFFFFF" stroke-width="1.5"/>
      <circle cx="${x2}" cy="${y2}" r="5" fill="#FF2A85" stroke="#FFFFFF" stroke-width="1.5"/>
      <text x="${x1 + 8}" y="${y1 + (y1 < 50 ? 15 : -8)}" fill="#00F0FF" font-size="11.5" font-weight="700">(${p1[0]}, ${p1[1]})</text>
      <text x="${x2 - 42}" y="${y2 - 8}" fill="#FFB800" font-size="11.5" font-weight="700">(${p2[0]}, ${p2[1]})</text>
      <text x="248" y="159" fill="#94A3B8" font-size="11">x</text>
      <text x="54" y="26" fill="#94A3B8" font-size="11">y</text>
    </svg>`;
  }

  if (svgTipo === "bar_chart") {
    const bars = svgDados.bars || [];
    const maxV = Math.max.apply(null, bars.map(function (b) { return b.val; }).concat([10]));
    const cols = ["#00F0FF", "#FF2A85", "#39FF88", "#FFB800"];
    let htmlBars = "";
    bars.forEach(function (b, idx) {
      const h = (b.val / maxV) * 105;
      const x = 32 + idx * 62;
      const y = 148 - h;
      htmlBars += `<rect x="${x}" y="${y}" width="38" height="${h}" rx="4" fill="${cols[idx % cols.length]}" fill-opacity="0.88"/>
        <text x="${x + 19}" y="${y - 6}" text-anchor="middle" fill="#FFFFFF" font-size="12" font-weight="800">${b.val}</text>
        <text x="${x + 19}" y="166" text-anchor="middle" fill="#CBD5E1" font-size="11.5" font-weight="700">${b.label}</text>`;
    });
    return `<svg viewBox="0 0 290 180" width="290" height="180" aria-label="Gráfico de Barras">
      <text x="145" y="18" text-anchor="middle" fill="#00F0FF" font-size="12" font-weight="700">${svgDados.title || ""}</text>
      <line x1="20" y1="148" x2="275" y2="148" stroke="#94A3B8" stroke-width="1.8"/>
      ${htmlBars}
    </svg>`;
  }

  if (svgTipo === "net_3d") {
    if (svgDados.shape === "prisma_tri") {
      return `<svg viewBox="0 0 260 170" width="260" height="170" aria-label="Planificação de Prisma Triangular">
        <rect x="45" y="55" width="54" height="62" fill="rgba(0,240,255,0.16)" stroke="#00F0FF" stroke-width="2"/>
        <rect x="99" y="55" width="54" height="62" fill="rgba(0,240,255,0.22)" stroke="#00F0FF" stroke-width="2"/>
        <rect x="153" y="55" width="54" height="62" fill="rgba(0,240,255,0.16)" stroke="#00F0FF" stroke-width="2"/>
        <polygon points="99,55 153,55 126,14" fill="rgba(255,184,0,0.25)" stroke="#FFB800" stroke-width="2"/>
        <polygon points="99,117 153,117 126,158" fill="rgba(255,184,0,0.25)" stroke="#FFB800" stroke-width="2"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 240 175" width="240" height="175" aria-label="Planificação de Pirâmide Quadrada">
      <rect x="92" y="60" width="56" height="56" fill="rgba(57,255,136,0.22)" stroke="#39FF88" stroke-width="2.2"/>
      <polygon points="92,60 148,60 120,12" fill="rgba(255,42,133,0.2)" stroke="#FF2A85" stroke-width="2"/>
      <polygon points="92,116 148,116 120,164" fill="rgba(255,42,133,0.2)" stroke="#FF2A85" stroke-width="2"/>
      <polygon points="92,60 92,116 44,88" fill="rgba(255,42,133,0.2)" stroke="#FF2A85" stroke-width="2"/>
      <polygon points="148,60 148,116 196,88" fill="rgba(255,42,133,0.2)" stroke="#FF2A85" stroke-width="2"/>
    </svg>`;
  }

  if (svgTipo === "polygon_angles") {
    if (svgDados.sides === 5) {
      return `<svg viewBox="0 0 220 175" width="220" height="175" aria-label="Pentágono em 3 triângulos">
        <polygon points="110,16 192,74 162,158 58,158 28,74" fill="rgba(0,240,255,0.14)" stroke="#00F0FF" stroke-width="2.5"/>
        <line x1="110" y1="16" x2="58" y2="158" stroke="#FFB800" stroke-width="2" stroke-dasharray="5 4"/>
        <line x1="110" y1="16" x2="162" y2="158" stroke="#FFB800" stroke-width="2" stroke-dasharray="5 4"/>
        <text x="64" y="108" fill="#FFB800" font-size="11" font-weight="700">180°</text>
        <text x="98" y="126" fill="#39FF88" font-size="11" font-weight="700">180°</text>
        <text x="134" y="108" fill="#FFB800" font-size="11" font-weight="700">180°</text>
      </svg>`;
    }
    return `<svg viewBox="0 0 220 175" width="220" height="175" aria-label="Hexágono Regular">
      <polygon points="110,18 178,54 178,122 110,158 42,122 42,54" fill="rgba(57,255,136,0.15)" stroke="#39FF88" stroke-width="2.5"/>
      <text x="110" y="93" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="700">6 lados iguais</text>
    </svg>`;
  }

  if (svgTipo === "rect_area") {
    if (svgDados.kind === "tri") {
      return `<svg viewBox="0 0 260 170" width="260" height="170" aria-label="Triângulo">
        <polygon points="40,142 220,142 150,32" fill="rgba(0,240,255,0.16)" stroke="#00F0FF" stroke-width="2.5"/>
        <line x1="150" y1="32" x2="150" y2="142" stroke="#FFB800" stroke-width="2" stroke-dasharray="5 4"/>
        <rect x="150" y="130" width="12" height="12" fill="none" stroke="#FFB800" stroke-width="1.5"/>
        <text x="130" y="160" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="700">base = ${svgDados.w} cm</text>
        <text x="160" y="92" fill="#FFB800" font-size="12.5" font-weight="700">h = ${svgDados.h} cm</text>
      </svg>`;
    }
    if (svgDados.kind === "lshape") {
      return `<svg viewBox="0 0 270 175" width="270" height="175" aria-label="Placa com recorte">
        <path d="M45 30 H165 V76 H225 V142 H45 Z" fill="rgba(57,255,136,0.16)" stroke="#39FF88" stroke-width="2.5"/>
        <rect x="165" y="30" width="60" height="46" fill="rgba(255,42,133,0.12)" stroke="#FF2A85" stroke-width="1.8" stroke-dasharray="4 3"/>
        <text x="135" y="162" text-anchor="middle" fill="#FFFFFF" font-size="12.5" font-weight="700">${svgDados.w} m</text>
        <text x="20" y="92" fill="#FFFFFF" font-size="12.5" font-weight="700">${svgDados.h} m</text>
        <text x="195" y="57" text-anchor="middle" fill="#FF2A85" font-size="11" font-weight="700">-${svgDados.cw}×${svgDados.ch}</text>
      </svg>`;
    }
    return `<svg viewBox="0 0 260 165" width="260" height="165" aria-label="Retângulo">
      <rect x="46" y="34" width="168" height="92" fill="rgba(0,240,255,0.16)" stroke="#00F0FF" stroke-width="2.5"/>
      <text x="130" y="148" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="700">${svgDados.w} m</text>
      <text x="224" y="85" fill="#FFB800" font-size="13" font-weight="700">${svgDados.h} m</text>
    </svg>`;
  }

  if (svgTipo === "pythagoras") {
    return `<svg viewBox="0 0 280 185" width="280" height="185" aria-label="Triângulo Retângulo — Pitágoras">
      <text x="140" y="18" text-anchor="middle" fill="#FFB800" font-size="12" font-weight="800">${svgDados.title || "Teorema de Pitágoras"}</text>
      <polygon points="56,154 224,154 56,42" fill="rgba(255,42,133,0.16)" stroke="#FF2A85" stroke-width="3"/>
      <rect x="56" y="138" width="16" height="16" fill="none" stroke="#FFB800" stroke-width="2"/>
      <text x="32" y="102" fill="#00F0FF" font-size="13.5" font-weight="800">${svgDados.a}</text>
      <text x="140" y="174" text-anchor="middle" fill="#00F0FF" font-size="13.5" font-weight="800">${svgDados.b}</text>
      <text x="158" y="88" fill="#39FF88" font-size="14" font-weight="800">${svgDados.c}</text>
    </svg>`;
  }
  return "";
}

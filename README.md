# Finanças do casal

App de gastos e planos de compra para dois celulares (iPhone e Android). Os arquivos ficam aqui; os gastos ficam no Firebase, protegidos por login.

## Ligar o Firebase

1. Em https://console.firebase.google.com, crie um projeto no plano gratuito (Spark). O Google Analytics não é necessário.
2. **Authentication > Método de login:** ative **Google** e **E-mail/senha**.
3. **Firestore Database:** crie o banco em modo de produção. Uma região no Brasil é `southamerica-east1`.
4. **Firestore > Regras:** cole o conteúdo de `firestore.rules`, troque `EMAIL_1` e `EMAIL_2` pelos e-mails do casal e publique.
5. **Configurações do projeto > Seus apps:** registre um app da Web e copie os dados para `config.js`.
6. **Authentication > Configurações > Domínios autorizados:** adicione o endereço do site, sem `https://` e sem a pasta.

## Colocar no ar

GitHub Pages no plano gratuito exige repositório público. Depois: **Settings > Pages > Deploy from a branch > main > / (root)**.

## No celular

- **iPhone:** abra o link no Safari, toque em Compartilhar e em Adicionar à Tela de Início.
- **Android:** abra no Chrome, toque no menu e em Adicionar à tela inicial.

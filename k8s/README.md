# Milión koček v Kubernetes

Deployment spouští dvě repliky Nginxu. Service typu `ClusterIP` směruje port 80 na port 8080 v kontejnerech. Hry i písma jsou součástí image. Profily zůstávají na zařízení hráče. Kontejner běží jako uživatel 101 a zapisovat může jen do dočasného svazku v `/tmp`.

## Sestavení a kontrola na počítači

Všechny příkazy spouštějte z kořene repozitáře. Dockerfile spustí jednotkové testy a sestaví web včetně service workeru.

```sh
docker build -t milionkocek:0.1.0 .
docker run --rm --read-only --cap-drop ALL --tmpfs /tmp:rw,size=16m,mode=1777 \
  -p 127.0.0.1:8080:8080 milionkocek:0.1.0
```

Otevřete [místní hru](http://127.0.0.1:8080/). V dalším terminálu můžete přes WebKit zkontrolovat offline instalaci a spuštění všech 58 her. Test očekává sestavení odpovídající `docs/release.json`. Při změnách webu tento soubor obnovte příkazem `npm run build`.

```sh
npm ci
npx playwright install webkit
node scripts/check-iphone.mjs http://127.0.0.1:8080/
```

Po kontrole zastavte kontejner klávesami Ctrl+C.

## Publikování image

Před prvním nasazením se přihlaste do GitHub Container Registry účtem s oprávněním zapisovat balíčky. Pro každý další build použijte novou verzi v příkazu i v [deployment.yaml](deployment.yaml).

```sh
docker login ghcr.io
docker buildx build --platform linux/amd64,linux/arm64 \
  --tag ghcr.io/michalmedvecky/milionkocek:0.1.0 --push .
```

U soukromého balíčku zajistěte v cílovém namespace přístup k registru. Pokud používáte existující Secret s názvem `ghcr-pull`, přidejte do `spec.template.spec` v Deploymentu následující položku.

```yaml
imagePullSecrets:
  - name: ghcr-pull
```

## Nasazení

Příkazy používají aktuální kontext a namespace. Před nasazením ověřte, kam směřují.

```sh
kubectl config current-context
kubectl kustomize k8s
kubectl apply --dry-run=server -k k8s
kubectl apply -k k8s
kubectl rollout status deployment/milionkocek
kubectl port-forward service/milionkocek 8080:80
```

Stejný test ve WebKitu můžete zopakovat přes port-forward. Při problému s novou verzí se můžete vrátit na předchozí revizi pomocí `kubectl rollout undo deployment/milionkocek`.

## Přístup z iPhonu

Service je dostupná uvnitř clusteru. Pro iPhone nastavte v Ingressu nebo Gateway vlastní doménu s platným HTTPS certifikátem. Směrujte celou cestu `/` na Service `milionkocek` na portu 80 bez přepisování cesty. Aplikace načítá soubory od kořene domény a offline instalace v Safari vyžaduje zabezpečený kontext. Vynechte úpravy obsahu na proxy, protože prohlížeč při instalaci porovnává kontrolní součty souborů.

V Safari otevřete tuto adresu a zvolte **Sdílet → Přidat na plochu**. Spusťte hru z ikony a před odpojením sítě počkejte na **Připraveno offline**.

# Yarbo

Steuern und überwachen Sie Ihren multifunktionalen Yarbo-Gartenroboter aus Gladys (Cloud-Zugang).

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **Yarbo** und klicken Sie auf **Installieren**.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie E-Mail und Passwort Ihres Yarbo-App-Kontos, die Adresse der Cloud-API und das Aktualisierungsintervall ein. Mit **Verbindung testen** prüfen Sie die Angaben.

> Yarbo veröffentlicht keine offizielle API. Die verwendeten Cloud-Endpunkte stammen aus Community-Arbeiten und sind nicht verifiziert: Prüfen Sie bei Fehlern die API-Adresse und die Logs der Integration.

## Geräte

Jeder Roboter des Kontos wird zu einem Gerät (identifiziert über die Seriennummer) mit Akkustand, Status (arbeitet, lädt, bereit, Fehler), Scheinwerferschalter und Taste zum Laden.

## Szenen und Dashboards

- **Auslöser**: _Roboterstatus geändert_ und _Roboterakku schwach_ (unter 20 %).
- **Aktionen**: _Roboter zum Laden schicken_, _Scheinwerfer des Roboters schalten_, _Roboter aktualisieren_.
- **Widget** _Yarbo-Roboter_: Akku, Status und Lade-Taste für jeden Roboter.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-yarbo/issues).

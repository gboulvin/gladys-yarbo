# Yarbo

Control and monitor your Yarbo multifunction garden robot from Gladys (cloud access).

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **Yarbo** and click **Install**.

## Configuration

Open the **Configuration** tab and enter the email and password of your Yarbo app account, the address of the cloud API, and the refresh interval. Use **Test the connection** to check them.

> Yarbo publishes no official API. The cloud endpoints used by this integration come from community work and are not verified: if the connection fails, check the API address and the integration logs.

## Devices

Each robot of the account becomes a device (identified by its serial number) with the battery level, the state (working, charging, idle, error), a headlight switch and a return-to-charge button.

## Scenes and dashboards

- **Triggers**: _Robot state changed_ and _Robot battery low_ (below 20 %).
- **Actions**: _Send the robot back to charge_, _Switch the robot headlight_, _Refresh the robots_.
- **Widget** _Yarbo robots_: battery, state and a return-to-charge button for each robot.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-yarbo/issues).

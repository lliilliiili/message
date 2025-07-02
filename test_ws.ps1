# PowerShell WebSocket Test Script

# 1. Login and get ws_ticket
$loginUri = "http://10.16.60.36:3000/auth/login"
$loginBody = @{
    emailOrUsername = "morgan"
    password = "morgan"
} | ConvertTo-Json

Write-Host "Attempting to log in..."
$loginResponse = Invoke-WebRequest -Uri $loginUri -Method POST -ContentType "application/json" -Body $loginBody
$loginData = $loginResponse.Content | ConvertFrom-Json
$wsTicket = $loginData.data.ws_ticket

if (-not $wsTicket) {
    Write-Host "Failed to get ws_ticket. Exiting."
    exit
}

Write-Host "Successfully got ws_ticket: $($wsTicket.Substring(0, 20))..."

# 2. Connect to WebSocket server

#Requires -Version 5

Add-Type -AssemblyName System.Net.WebSockets.Client

$wsUri = "ws://10.16.60.36:3001/socket.io/?EIO=4&transport=websocket"
$client = New-Object System.Net.WebSockets.Client.ClientWebSocket

# Set authentication headers (via query parameter for socket.io)
$uriBuilder = New-Object System.UriBuilder($wsUri)
$uriBuilder.Query = "EIO=4&transport=websocket&ws_ticket=$wsTicket"
$finalUri = $uriBuilder.Uri

Write-Host "Connecting to WebSocket: $finalUri"

$cancellationTokenSource = New-Object System.Threading.CancellationTokenSource

try {
    $client.ConnectAsync($finalUri, $cancellationTokenSource.Token).GetAwaiter().GetResult()
    Write-Host "WebSocket connection established!"

    # Keep the connection open for a few seconds to see if server disconnects
    Write-Host "Waiting for 10 seconds..."
    Start-Sleep -Seconds 10

    # Close the connection
    Write-Host "Closing connection..."
    $client.CloseAsync('NormalClosure', 'Closing', $cancellationTokenSource.Token).GetAwaiter().GetResult()
    Write-Host "Connection closed."
} catch {
    Write-Host "Error connecting to WebSocket: $($_.Exception.Message)"
} finally {
    if ($client) {
        $client.Dispose()
    }
    $cancellationTokenSource.Dispose()
}
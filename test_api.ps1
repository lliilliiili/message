# 測試 API 連接腳本
$uri = "http://10.16.60.36:3000/auth/login"
$body = @{
    emailOrUsername = "morgan"
    password = "morgan"
} | ConvertTo-Json

try {
    Write-Host "Testing API endpoint: $uri"
    Write-Host "Request body: $body"
    
    $response = Invoke-WebRequest -Uri $uri -Method POST -ContentType "application/json" -Body $body -TimeoutSec 10
    
    Write-Host "Success! Status Code: $($response.StatusCode)"
    Write-Host "Response: $($response.Content)"
} catch {
    Write-Host "Error occurred:"
    Write-Host "Status Code: $($_.Exception.Response.StatusCode.value__)"
    Write-Host "Error Message: $($_.Exception.Message)"
    
    if ($_.Exception.Response) {
        try {
            $stream = $_.Exception.Response.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($stream)
            $responseBody = $reader.ReadToEnd()
            $reader.Close()
            Write-Host "Response Body: $responseBody"
        } catch {
            Write-Host "Could not read response body: $($_.Exception.Message)"
        }
    }
}
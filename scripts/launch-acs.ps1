# IBM i ACS Session Launcher
# This script launches an ACS session and optionally performs automated login

param(
    [Parameter(Mandatory=$true)]
    [string]$SessionFile,
    
    [Parameter(Mandatory=$false)]
    [string]$Username,
    
    [Parameter(Mandatory=$false)]
    [string]$Password,
    
    [Parameter(Mandatory=$false)]
    [switch]$AutoLogin
)

# Function to launch ACS session
function Launch-ACSSession {
    param([string]$SessionPath)
    
    # Write-Host "Launching ACS session: $SessionPath"
    
    if (-not (Test-Path $SessionPath)) {
        Write-Error "Session file not found: $SessionPath"
        exit 1
    }
    
    $process = Start-Process $SessionPath -PassThru
    
    if ($null -eq $process) {
        Write-Error "Failed to launch ACS session"
        exit 1
    }
    
    # Write-Host "ACS session launched successfully (PID: $($process.Id))"
    return $process
}

# Function to perform automated login
function Invoke-AutoLogin {
    param(
        [string]$User,
        [string]$Pass
    )
    
    # Write-Host "Waiting for ACS window to initialize..."
    Start-Sleep -Seconds 4
    
    # Load required assemblies for window manipulation
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type @"
    using System;
    using System.Runtime.InteropServices;
    public class WinAPI {
        [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
        [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    }
"@
    
    # Find the ACS window
    # Write-Host "Searching for ACS window..."
    $acsWindow = Get-Process | Where-Object {
        $_.MainWindowTitle -like "*system_Name*" -or 
        $_.ProcessName -like "*javaw*" -or 
        $_.ProcessName -like "*acslaunch*"
    } | Select-Object -First 1
    
    if ($null -eq $acsWindow) {
        Write-Error "ACS window not found"
        exit 1
    }
    
    # Write-Host "Found ACS window: $($acsWindow.ProcessName) (PID: $($acsWindow.Id))"
    
    # Activate the window
    [void][WinAPI]::ShowWindow($acsWindow.MainWindowHandle, 9)  # SW_RESTORE
    [void][WinAPI]::SetForegroundWindow($acsWindow.MainWindowHandle)
    
    Start-Sleep -Milliseconds 1000
    
    # Send username
    # Write-Host "Sending username..."
    [void][System.Windows.Forms.SendKeys]::SendWait($User)
    Start-Sleep -Milliseconds 500
    
    # Tab to password field
    [void][System.Windows.Forms.SendKeys]::SendWait("{TAB}")
    Start-Sleep -Milliseconds 500
    
    # Send password
    # Write-Host "Sending password..."
    [void][System.Windows.Forms.SendKeys]::SendWait($Pass)
    Start-Sleep -Milliseconds 500
    
    # Press Enter to login
    [void][System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    
    # Wait for green-screen window to appear after sign-on dialog closes
    Start-Sleep -Seconds 5
    
    # Find the 5250 green-screen window (it may be a different handle now)
    $greenScreenWindow = Get-Process | Where-Object {
        ($_.MainWindowTitle -like "*system_Name*" -or 
         $_.MainWindowTitle -like "*5250*" -or
         $_.MainWindowTitle -like "*Session*" -or
         $_.ProcessName -like "*javaw*") -and
        $_.MainWindowHandle -ne [IntPtr]::Zero
    } | Select-Object -First 1
    
    if ($null -ne $greenScreenWindow) {
        return [Int64]$greenScreenWindow.MainWindowHandle
    }
    
    # Fallback to original handle
    return [Int64]$acsWindow.MainWindowHandle
}

# Main execution
try {
    $process = Launch-ACSSession -SessionPath $SessionFile
    
    if ($AutoLogin -and $Username -and $Password) {
        $windowHandle = Invoke-AutoLogin -User $Username -Pass $Password
        
        # Output JSON result for Node.js consumption
        $result = @{
            success = $true
            processId = $process.Id
            windowHandle = $windowHandle
            message = "ACS session launched and login completed"
        }
    } else {
        # Output JSON result for Node.js consumption
        $result = @{
            success = $true
            processId = $process.Id
            windowHandle = [Int64]$process.MainWindowHandle
            message = "ACS session launched successfully"
        }
    }
    
    Write-Output ($result | ConvertTo-Json -Compress)
    exit 0
    
} catch {
    $errorResult = @{
        success = $false
        error = $_.Exception.Message
    }
    Write-Output ($errorResult | ConvertTo-Json -Compress)
    exit 1
}

# Made with Bob

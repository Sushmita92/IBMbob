# Send Keys to Active Window
# This script sends keystrokes to a specified window

param(
    [Parameter(Mandatory=$true)]
    [string]$Keys,
    
    [Parameter(Mandatory=$false)]
    [long]$WindowHandle,
    
    [Parameter(Mandatory=$false)]
    [int]$DelayMs = 100
)

try {
    # Load required assemblies
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type @"
    using System;
    using System.Runtime.InteropServices;
    public class WinAPI {
        [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
        [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
        [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);
    }
"@
    
    if ($WindowHandle -gt 0) {
        $handle = [IntPtr]::new($WindowHandle)
        
        # Check if window is valid
        if (-not [WinAPI]::IsWindow($handle)) {
            throw "Invalid window handle: $WindowHandle"
        }
        
        # Activate the window
        [WinAPI]::ShowWindow($handle, 9)  # SW_RESTORE
        [void][WinAPI]::SetForegroundWindow($handle)
        
        Start-Sleep -Milliseconds 500
    } else {
        # No handle provided - find and activate ACS window
        $acsWindow = Get-Process | Where-Object {
            $_.MainWindowTitle -like "*system_Name*" -or 
            $_.MainWindowTitle -like "*5250*" -or
            ($_.ProcessName -like "*javaw*" -and $_.MainWindowTitle -ne "") -or
            ($_.ProcessName -like "*acslaunch*" -and $_.MainWindowTitle -ne "")
        } | Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero } | Select-Object -First 1
        
        if ($null -ne $acsWindow) {
            [void][WinAPI]::ShowWindow($acsWindow.MainWindowHandle, 9)
            [void][WinAPI]::SetForegroundWindow($acsWindow.MainWindowHandle)
            Start-Sleep -Milliseconds 500
        } else {
            throw "ACS window not found. Please launch a session first."
        }
    }
    
    # Send the keys
    # Write-Host "Sending keys: $Keys"
    [System.Windows.Forms.SendKeys]::SendWait($Keys)
    
    # Wait after sending keys
    Start-Sleep -Milliseconds $DelayMs
    
    # Output JSON result
    $result = @{
        success = $true
        message = "Keys sent successfully"
        keys = $Keys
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

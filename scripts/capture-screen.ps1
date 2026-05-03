# IBM i ACS Screen Capture
# This script captures a screenshot of the ACS window

param(
    [Parameter(Mandatory=$false)]
    [long]$WindowHandle,
    
    [Parameter(Mandatory=$false)]
    [string]$OutputPath
)

# Function to find ACS window
function Find-ACSWindow {
    Write-Verbose "Searching for ACS window..."
    
    # Find all candidate windows
    $candidates = Get-Process | Where-Object {
        $_.MainWindowTitle -like "*system_Name*" -or 
        $_.MainWindowTitle -like "*IBM i Access*" -or
        $_.MainWindowTitle -like "*5250*" -or
        $_.MainWindowTitle -like "*Session*" -or
        ($_.ProcessName -like "*javaw*" -and $_.MainWindowTitle -ne "")
    }
    
    foreach ($c in $candidates) {
        [Console]::Error.WriteLine("[CAPTURE-DEBUG] Candidate: PID=$($c.Id) Name=$($c.ProcessName) Title='$($c.MainWindowTitle)' Handle=$($c.MainWindowHandle)")
    }
    
    $acsWindow = $candidates | Select-Object -First 1
    
    if ($null -eq $acsWindow) {
        throw "ACS window not found. Please ensure ACS session is running."
    }
    
    [Console]::Error.WriteLine("[CAPTURE-DEBUG] Selected: PID=$($acsWindow.Id) Name=$($acsWindow.ProcessName) Title='$($acsWindow.MainWindowTitle)' Handle=$($acsWindow.MainWindowHandle)")
    return $acsWindow
}

# Function to capture window screenshot
function Capture-WindowScreenshot {
    param(
        [IntPtr]$Handle,
        [string]$FilePath
    )
    
    # Load required assemblies
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing
    Add-Type @"
    using System;
    using System.Runtime.InteropServices;
    public class WinAPI {
        [DllImport("user32.dll")]
        public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
        
        [DllImport("user32.dll")]
        public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdcBlt, uint nFlags);
        
        [DllImport("user32.dll")]
        public static extern bool IsWindow(IntPtr hWnd);
        
        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);
        
        [DllImport("user32.dll")]
        public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    }
    
    [StructLayout(LayoutKind.Sequential)]
    public struct RECT {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }
"@
    
    # Verify window is valid
    if (-not [WinAPI]::IsWindow($Handle)) {
        throw "Invalid window handle"
    }
    
    # Bring window to foreground
    [WinAPI]::ShowWindow($Handle, 9)  # SW_RESTORE
    [WinAPI]::SetForegroundWindow($Handle)
    Start-Sleep -Milliseconds 500
    
    # Get window dimensions
    $rect = New-Object RECT
    [WinAPI]::GetWindowRect($Handle, [ref]$rect) | Out-Null
    
    $width = $rect.Right - $rect.Left
    $height = $rect.Bottom - $rect.Top
    
    Write-Verbose "Window dimensions: ${width}x${height}"
    
    if ($width -le 0 -or $height -le 0) {
        throw "Invalid window dimensions"
    }
    
    # Create bitmap
    $bitmap = New-Object System.Drawing.Bitmap($width, $height)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    
    try {
        # Always use CopyFromScreen - PrintWindow does not work with Java/ACS windows
        $graphics.CopyFromScreen($rect.Left, $rect.Top, 0, 0, 
            [System.Drawing.Size]::new($width, $height))
        
        # Save to file
        $bitmap.Save($FilePath, [System.Drawing.Imaging.ImageFormat]::Png)
        Write-Verbose "Screenshot saved to: $FilePath"
        
        return @{
            width = $width
            height = $height
            path = $FilePath
        }
        
    } finally {
        if ($null -ne $graphics) {
            $graphics.Dispose()
        }
        if ($null -ne $bitmap) {
            $bitmap.Dispose()
        }
    }
}

# Main execution
try {
    # Determine output path
    if ([string]::IsNullOrEmpty($OutputPath)) {
        $tempDir = [System.IO.Path]::GetTempPath()
        $timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
        $OutputPath = Join-Path $tempDir "acs_screen_$timestamp.png"
    }
    
    # Find or use provided window handle
    if ($WindowHandle -gt 0) {
        $handle = [IntPtr]::new($WindowHandle)
        Write-Verbose "Using provided window handle: $WindowHandle"
        
        # Verify handle is still valid, fall back to finding window if not
        Add-Type @"
        using System;
        using System.Runtime.InteropServices;
        public class WinCheck {
            [DllImport("user32.dll")]
            public static extern bool IsWindow(IntPtr hWnd);
        }
"@
        if (-not [WinCheck]::IsWindow($handle)) {
            Write-Verbose "Window handle invalid, searching for ACS window..."
            $acsWindow = Find-ACSWindow
            $handle = $acsWindow.MainWindowHandle
        }
    } else {
        $acsWindow = Find-ACSWindow
        $handle = $acsWindow.MainWindowHandle
    }
    
    # Capture screenshot
    $captureInfo = Capture-WindowScreenshot -Handle $handle -FilePath $OutputPath
    
    # Output JSON result
    $result = @{
        success = $true
        path = $captureInfo.path
        width = $captureInfo.width
        height = $captureInfo.height
        windowHandle = [Int64]$handle
        message = "Screenshot captured successfully"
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
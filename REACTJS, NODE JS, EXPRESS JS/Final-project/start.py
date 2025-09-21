#!/usr/bin/env python3
"""
Simple startup script for Fraud Detection System
"""

import subprocess
import sys
import os
import time

def start_ml_service():
    """Start ML service"""
    print("🐍 Starting ML Service...")
    try:
        process = subprocess.Popen(['python', 'ml_service.py'])
        time.sleep(2)
        print("✅ ML Service started on port 5000")
        return process
    except Exception as e:
        print(f"❌ Failed to start ML service: {e}")
        return None

def start_backend():
    """Start backend server"""
    print("🚀 Starting Backend...")
    try:
        process = subprocess.Popen(['node', 'server.js'], cwd='backend')
        time.sleep(2)
        print("✅ Backend started on port 1729")
        return process
    except Exception as e:
        print(f"❌ Failed to start backend: {e}")
        return None

def start_frontend():
    """Start frontend"""
    print("⚛️ Starting Frontend...")
    try:
        env = os.environ.copy()
        env['BROWSER'] = 'none'
        process = subprocess.Popen(['npm', 'start'], 
                                 cwd='frontend/fraud-detection-main', 
                                 env=env)
        time.sleep(5)
        print("✅ Frontend started on port 3000")
        return process
    except Exception as e:
        print(f"❌ Failed to start frontend: {e}")
        return None

def main():
    print("🛡️ FRAUD DETECTION SYSTEM")
    print("=" * 40)
    
    processes = []
    
    # Start services
    ml_process = start_ml_service()
    if ml_process:
        processes.append(ml_process)
    
    backend_process = start_backend()
    if backend_process:
        processes.append(backend_process)
    
    frontend_process = start_frontend()
    if frontend_process:
        processes.append(frontend_process)
    
    if len(processes) == 3:
        print("\n🎉 All services started!")
        print("🌐 Open http://localhost:3000 in your browser")
        print("🧪 Run 'python test_integration.py' to test services")
        print("⚠️ Press Ctrl+C to stop all services")
        
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            print("\n🛑 Stopping services...")
            for process in processes:
                try:
                    process.terminate()
                    process.wait(timeout=5)
                except:
                    process.kill()
            print("✅ All services stopped")
    else:
        print("❌ Some services failed to start")
        print("🧪 Run 'python test_integration.py' to diagnose issues")
        for process in processes:
            try:
                process.terminate()
            except:
                pass

if __name__ == '__main__':
    main()
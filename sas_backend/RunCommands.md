Step 1: Create venv in python version 3.11
```shell
py -3.11 -m venv venv
```

Step 2: Activate venv
```shell
venv/Scripts/activate
venv/Scripts/Activate.ps1
```

Step 3: Install required packages
```shell
pip install -r requirements.txt
```

Step 4: Run the application
```shell
uvicorn main:app --reload

python -m uvicorn main:app --reload
```